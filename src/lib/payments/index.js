import { razorpayProvider } from './razorpay'
import { cashfreeProvider } from './cashfree'

/**
 * Central switch for which payment gateway is active.
 * Change VITE_PAYMENT_PROVIDER in .env to swap providers app-wide —
 * no other file needs to change.
 */
const providers = {
  razorpay: razorpayProvider,
  cashfree: cashfreeProvider,
  // phonepe: phonepeProvider,  <- add when implemented
}

const activeProviderName = import.meta.env.VITE_PAYMENT_PROVIDER || 'razorpay'

if (!providers[activeProviderName]) {
  console.error(
    `Unknown VITE_PAYMENT_PROVIDER "${activeProviderName}". Falling back to razorpay. ` +
      `Valid options: ${Object.keys(providers).join(', ')}`
  )
}

/** @type {import('./types').PaymentProvider} */
export const paymentProvider = providers[activeProviderName] || providers.razorpay

export const activeProvider = activeProviderName
