/**
 * Payment Provider Interface
 * ---------------------------------------------------------------
 * Every gateway adapter (Razorpay, Cashfree, PhonePe, ...) must
 * implement this shape. Donate.jsx and Checkout.jsx only ever call
 * these three functions — they never talk to a specific SDK
 * directly. To add a new provider:
 *
 *   1. Create src/lib/payments/<provider>.js implementing this shape
 *   2. Register it in src/lib/payments/index.js
 *   3. Flip VITE_PAYMENT_PROVIDER in .env
 *
 * No changes needed in any page/component.
 *
 * @typedef {Object} PaymentProvider
 * @property {(params: CheckoutParams) => Promise<void>} openCheckout
 *   Opens the provider's checkout UI (modal, redirect, or QR) and
 *   calls params.onSuccess(result) or params.onFailure(error) when done.
 *
 * @typedef {Object} CheckoutParams
 * @property {number} amount            - Amount in INR (rupees, not paise)
 * @property {string} name              - Payer name
 * @property {string} email             - Payer email
 * @property {string} [phone]           - Payer phone
 * @property {string} description       - Shown on the checkout UI, e.g. "Donation" or "Order #123"
 * @property {string} [receiptId]       - Your internal reference (donation id / order id)
 * @property {(result: PaymentResult) => void} onSuccess
 * @property {(error: PaymentError) => void} onFailure
 *
 * @typedef {Object} PaymentResult
 * @property {string} paymentId         - Provider's payment/transaction id
 * @property {string} [orderId]         - Provider's order id, if applicable
 * @property {string} provider          - Which provider handled this ('razorpay', 'cashfree', ...)
 *
 * @typedef {Object} PaymentError
 * @property {string} message
 * @property {string} [code]
 */

export {} // this file only documents the shape (JSDoc); no runtime code
