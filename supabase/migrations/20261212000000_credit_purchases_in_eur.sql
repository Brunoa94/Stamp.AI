-- Credits are sold in euros, with discounted packages. The price no longer
-- divides evenly into a per-credit rate, so stripe-webhook passes the credit
-- count it verified against the price table (supabase/functions/_shared/creditPricing.ts)
-- instead of a per-credit price.
DROP FUNCTION IF EXISTS public.grant_stripe_purchase_credits(TEXT, UUID, INTEGER, INTEGER, TEXT, TEXT, TEXT, JSONB);

CREATE FUNCTION public.grant_stripe_purchase_credits(
  p_payment_intent_id TEXT,
  p_user_id UUID,
  p_amount_cents INTEGER,
  p_credits INTEGER,
  p_currency TEXT,
  p_customer_id TEXT DEFAULT NULL,
  p_payment_method_type TEXT DEFAULT 'card',
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_transaction_id UUID;
  v_balance INTEGER;
BEGIN
  IF p_user_id IS NULL OR p_payment_intent_id IS NULL OR p_payment_intent_id = ''
    OR p_amount_cents IS NULL OR p_amount_cents <= 0
    OR p_credits IS NULL OR p_credits <= 0
    OR p_currency IS NULL OR upper(p_currency) <> 'EUR' THEN
    RAISE EXCEPTION 'Invalid credit purchase';
  END IF;

  -- Claim the payment first. A concurrent duplicate waits here and then exits.
  -- If any subsequent write fails, the claim and balance change both roll back.
  INSERT INTO public.credit_transactions (
    user_id, transaction_type, amount, balance_after, reference_id, description
  ) VALUES (
    p_user_id, 'purchase', p_credits, 0, p_payment_intent_id,
    'Purchased ' || p_credits || ' credits'
  ) ON CONFLICT (reference_id)
    WHERE transaction_type = 'purchase' AND reference_id IS NOT NULL
    DO NOTHING
  RETURNING id INTO v_transaction_id;

  IF v_transaction_id IS NULL THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.user_credits(user_id, credits, updated_at)
    VALUES (p_user_id, p_credits, now())
    ON CONFLICT (user_id) DO UPDATE
      SET credits = COALESCE(user_credits.credits, 0) + EXCLUDED.credits,
          updated_at = now()
    RETURNING credits INTO v_balance;

  UPDATE public.credit_transactions SET balance_after = v_balance
    WHERE id = v_transaction_id;

  PERFORM public.upsert_stripe_payment_transaction(
    p_payment_intent_id, p_user_id, p_customer_id, p_amount_cents / 100.0,
    lower(p_currency), 'succeeded', p_payment_method_type,
    p_metadata || jsonb_build_object('type', 'credit_purchase')
  );
  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_stripe_purchase_credits(TEXT, UUID, INTEGER, INTEGER, TEXT, TEXT, TEXT, JSONB)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_stripe_purchase_credits(TEXT, UUID, INTEGER, INTEGER, TEXT, TEXT, TEXT, JSONB)
  TO service_role;
