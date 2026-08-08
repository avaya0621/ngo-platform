export default function Checkout() {
  // TODO:
  // - Cart summary (from useCart())
  // - Optional add-on donation at checkout
  // - Shipping address form
  // - Razorpay payment
  // - On success: insert `orders` + `order_items`, decrement stock, clear cart
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Checkout</h1>
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
        Cart summary + shipping form + payment goes here
      </div>
    </div>
  )
}
