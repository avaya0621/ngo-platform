/**
 * Razorpay adapter — implements the PaymentProvider interface (see types.js).
 * This is the ONLY file that should import/reference the Razorpay SDK.
 *
 * NOTE ON ARCHITECTURE (important once you go live):
 * Creating the Razorpay "order" should really happen on a server (a Supabase
 * Edge Function) using your Razorpay *secret* key, not in the browser —
 * the secret key must never ship to the client. This adapter currently
 * opens Checkout directly with the amount for TEST MODE / development
 * speed. Before going live with real payments, add a
 * `supabase/functions/create-razorpay-order` Edge Function that creates the
 * order server-side and returns just the order_id to the client, then
 * update `openCheckout` below to call that function first.
 */

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve()
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = resolve
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout script'))
    document.body.appendChild(script)
  })
}

/** @type {import('./types').PaymentProvider} */
export const razorpayProvider = {
  async openCheckout({ amount, name, email, phone, description, receiptId, onSuccess, onFailure }) {
    try {
      await loadRazorpayScript()
    } catch (err) {
      onFailure({ message: err.message })
      return
    }

    const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID
    if (!keyId) {
      onFailure({ message: 'Missing VITE_RAZORPAY_KEY_ID in .env' })
      return
    }

    const options = {
      key: keyId,
      amount: Math.round(amount * 100), // Razorpay expects paise
      currency: 'INR',
      name: 'NGO Name', // TODO: replace with real NGO name
      description,
      notes: { receipt_id: receiptId || '' },
      prefill: { name, email, contact: phone || '' },
      theme: { color: '#ea580c' },
      handler: function (response) {
        onSuccess({
          paymentId: response.razorpay_payment_id,
          orderId: response.razorpay_order_id || null,
          provider: 'razorpay',
        })
      },
      modal: {
        ondismiss: function () {
          onFailure({ message: 'Payment cancelled by user', code: 'cancelled' })
        },
      },
    }

    const rzp = new window.Razorpay(options)
    rzp.on('payment.failed', function (response) {
      onFailure({ message: response.error.description, code: response.error.code })
    })
    rzp.open()
  },
}
