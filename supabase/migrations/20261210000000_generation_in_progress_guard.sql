-- One running generation per user. A debit is running until it is settled or
-- refunded; a debit older than the route's maxDuration (120 s) never blocks, so
-- a request that crashed before settling releases the user on its own.
ALTER TABLE public.generation_credit_debits ADD COLUMN settled_at TIMESTAMPTZ;
CREATE INDEX generation_credit_debits_user_created_idx
  ON public.generation_credit_debits (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.spend_generation_credit(p_user_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE balance INTEGER; reset_date DATE; purchased INTEGER; receipt UUID; debit_source TEXT;
BEGIN
  IF COALESCE(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'Server access required' USING ERRCODE='42501'; END IF;
  SELECT coins,coins_reset_at INTO balance,reset_date FROM profiles WHERE id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Profile not found'; END IF;
  IF reset_date IS NULL OR reset_date<CURRENT_DATE THEN balance:=5; reset_date:=CURRENT_DATE; END IF;
  IF (SELECT count(*) FROM generation_credit_debits WHERE user_id=p_user_id AND created_at>now()-interval '1 minute')>=20 THEN
    RAISE EXCEPTION 'Too many generation requests' USING ERRCODE='PT429';
  END IF;
  -- The profile row lock above serialises spends per user, so this check is race-free.
  -- It runs before the balance check: a second request gets 409 even with no coins left.
  IF EXISTS (SELECT 1 FROM generation_credit_debits WHERE user_id=p_user_id AND settled_at IS NULL
             AND refunded_at IS NULL AND created_at>now()-interval '120 seconds') THEN
    RAISE EXCEPTION 'Generation already in progress' USING ERRCODE='PT409';
  END IF;
  IF balance>0 THEN
    UPDATE profiles SET coins=balance-1,coins_reset_at=reset_date,updated_at=now() WHERE id=p_user_id;
    debit_source:='daily';
  ELSE
    UPDATE profiles SET coins=COALESCE(balance,0),coins_reset_at=reset_date WHERE id=p_user_id;
    UPDATE user_credits SET credits=credits-1,updated_at=now() WHERE user_id=p_user_id AND credits>0 RETURNING credits INTO purchased;
    IF NOT FOUND THEN RETURN NULL; END IF;
    debit_source:='purchased';
  END IF;
  INSERT INTO generation_credit_debits(user_id,source) VALUES(p_user_id,debit_source) RETURNING id INTO receipt;
  IF debit_source='purchased' THEN
    INSERT INTO credit_transactions(user_id,transaction_type,amount,balance_after,reference_id,description)
      VALUES(p_user_id,'usage',-1,purchased,receipt::TEXT,'Image generation');
  END IF;
  RETURN receipt;
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_generation_credit(p_debit_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
  IF COALESCE(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'Server access required' USING ERRCODE='42501'; END IF;
  UPDATE generation_credit_debits SET settled_at=now()
    WHERE id=p_debit_id AND settled_at IS NULL AND refunded_at IS NULL;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.spend_generation_credit(UUID),public.settle_generation_credit(UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.spend_generation_credit(UUID),public.settle_generation_credit(UUID) TO service_role;
