import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import type Stripe from 'https://esm.sh/stripe@16.12.0?target=deno'
import { ErrorCodes, handleError, FunctionError } from "../_shared/errors.ts"
import { validateEnvVars, validateRequest } from "../_shared/validators.ts"
import { corsHeadersFor } from '../_shared/cors.ts'
import {
  STRIPE_MODE_METADATA_KEY,
  createStripeClient,
  resolveRequestedStripeMode,
} from "../_shared/stripeConfig.ts"
import { assertCreditPurchaseEnabled } from "../_shared/creditPurchasePolicy.ts"
import { CREDIT_CURRENCY, creditPriceCents } from "../_shared/creditPricing.ts"
import "../_shared/sentry.ts";

// Credit-specific error codes
const CreditErrors = {
  CREDITS_REQUIRED: () => new FunctionError(400, 'CREDITS_REQUIRED', 'credits amount is required'),
  AMOUNT_MISMATCH: () => new FunctionError(400, 'AMOUNT_MISMATCH', 'amount does not match credits price'),
}

interface CreateCreditPaymentRequest {
  amount: number
  credits: number
  currency?: string
  /** Use Stripe Test Mode credentials instead of live ones */
  test_mode?: boolean
}

interface CreditPaymentResponse {
  success: boolean
  clientSecret: string
  paymentIntentId: string
}

/**
 * Verify authentication - accepts both user JWT tokens and service role key
 */
async function verifyAuth(authHeader: string | null): Promise<{ userId: string; userEmail: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ErrorCodes.INVALID_TOKEN()
  }

  const token = authHeader.replace('Bearer ', '')
  const supabaseUrl = validateEnvVars.supabaseUrl()
  const supabaseAnonKey = validateEnvVars.supabaseAnonKey()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  // Check if it's the service role key (server-to-server calls)
  if (serviceRoleKey && token === serviceRoleKey) {
    console.log('Authenticated with service role key')
    return {
      userId: 'service-role',
      userEmail: 'service@system.internal',
    }
  }

  // Otherwise, validate as user JWT token
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'apikey': supabaseAnonKey,
    },
  })

  if (!response.ok) {
    console.error('Auth verification failed:', response.status, response.statusText)
    throw ErrorCodes.INVALID_TOKEN()
  }

  const user = await response.json()

  if (!user || !user.id) {
    throw ErrorCodes.INVALID_TOKEN()
  }

  console.log('Authenticated user:', user.id)
  return {
    userId: user.id,
    userEmail: user.email || '',
  }
}

serve(async (req) => {
  const corsHeaders = corsHeadersFor(req)
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    })
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('authorization')
    const { userId, userEmail } = await verifyAuth(authHeader)

    console.log('Authenticated user for credit purchase:', userId)

    // Rejected before any payment intent exists, so nothing is charged.
    assertCreditPurchaseEnabled()

    const {
      amount,
      credits,
      currency = CREDIT_CURRENCY,
      test_mode = false,
    }: CreateCreditPaymentRequest = await req.json()

    // Pick the credential set up-front so a misconfigured test request
    // fails before any pricing work is done.
    const stripeMode = resolveRequestedStripeMode(test_mode)
    const stripe = createStripeClient(stripeMode, '2023-10-16')
    if (!credits) throw CreditErrors.CREDITS_REQUIRED()

    // Derive the charge amount server-side from the credit count. Never trust
    // a client-supplied `amount` (that would let a user pay €0.10 for any
    // number of credits). If the client sent an amount, it must match.
    if (typeof currency !== 'string' || currency.toLowerCase() !== CREDIT_CURRENCY || userId === 'service-role') {
      throw ErrorCodes.INVALID_REQUEST_BODY()
    }
    const amountCents = creditPriceCents(credits)
    if (typeof amount === 'number' && Math.round(amount * 100) !== amountCents) {
      throw CreditErrors.AMOUNT_MISMATCH()
    }

    // Build payment intent options for credit purchase
    const paymentIntentOptions: Stripe.PaymentIntentCreateParams = {
      amount: amountCents,
      currency: CREDIT_CURRENCY,
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        type: 'credit_purchase',
        user_id: userId,
        user_email: userEmail,
        credits: credits.toString(),
        amount_cents: amountCents.toString(),
        [STRIPE_MODE_METADATA_KEY]: stripeMode,
      },
    }

    // Create payment intent
    let paymentIntent
    try {
      paymentIntent = await stripe.paymentIntents.create(paymentIntentOptions)
      console.log('Created payment intent for credit purchase:', paymentIntent.id)
    } catch (stripeError: unknown) {
      const errorMessage = stripeError instanceof Error ? stripeError.message : JSON.stringify(stripeError)
      throw ErrorCodes.STRIPE_API_ERROR(errorMessage)
    }

    const response: CreditPaymentResponse = {
      success: true,
      clientSecret: paymentIntent.client_secret!,
      paymentIntentId: paymentIntent.id
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error creating credit payment intent:', error)
    return handleError(error, corsHeaders)
  }
})
