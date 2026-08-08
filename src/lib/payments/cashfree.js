/**
 * Cashfree adapter — STUB. Implements the same PaymentProvider interface
 * as razorpay.js. Fill this in if/when you switch providers; nothing
 * outside src/lib/payments/ needs to change.
 *
 * Docs: https://docs.cashfree.com/docs/js-sdk-integration
 */

/** @type {import('./types').PaymentProvider} */
export const cashfreeProvider = {
  async openCheckout({ amount, name, email, phone, description, receiptId, onSuccess, onFailure }) {
    onFailure({
      message:
        'Cashfree adapter not implemented yet. Implement openCheckout() in cashfree.js following the same shape as razorpay.js, then set VITE_PAYMENT_PROVIDER=cashfree in .env.',
    })
  },
}
