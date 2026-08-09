import { useLocation, Link } from 'react-router-dom'

export default function OrderConfirmation() {
  const location = useLocation()
  const orderId = location.state?.orderId

  return (
    <div className="mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Order placed! 🎉</h1>
      <p className="mb-1 text-gray-600">Thank you for supporting our hostels.</p>
      {orderId && (
        <p className="mb-6 text-sm text-gray-400">Order ID: {orderId.slice(0, 8)}</p>
      )}
      <Link to="/store" className="text-brand-600 hover:underline">
        Continue shopping
      </Link>
    </div>
  )
}
