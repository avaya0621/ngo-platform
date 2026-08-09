import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { paymentProvider } from '../../lib/payments'

const ADD_ON_OPTIONS = [0, 50, 100, 200]

export default function Checkout() {
  const { items, subtotal, addOnDonation, setAddOnDonation, total, clearCart, updateQuantity, removeItem } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [status, setStatus] = useState(null) // null | 'processing' | 'error'
  const [errorMsg, setErrorMsg] = useState('')

  async function handleCheckout(e) {
    e.preventDefault()
    if (items.length === 0) return
    setStatus('processing')
    setErrorMsg('')

    // 1. Check stock BEFORE charging the card — avoids the bad scenario
    //    where payment succeeds but we then discover we can't fulfill it.
    const variantIds = items.filter((i) => i.variant_id).map((i) => i.variant_id)
    if (variantIds.length > 0) {
      const { data: currentVariants, error: stockCheckError } = await supabase
        .from('product_variants')
        .select('id, stock, variant_label')
        .in('id', variantIds)

      if (stockCheckError) {
        setStatus('error')
        setErrorMsg('Could not verify stock. Please try again.')
        return
      }

      const stockById = Object.fromEntries((currentVariants || []).map((v) => [v.id, v.stock]))
      const insufficientItems = items.filter(
        (item) => item.variant_id && (stockById[item.variant_id] ?? 0) < item.quantity
      )

      if (insufficientItems.length > 0) {
        setStatus('error')
        setErrorMsg(
          `Not enough stock for: ${insufficientItems
            .map((i) => `${i.name}${i.variant ? ` (${i.variant})` : ''} — only ${stockById[i.variant_id] ?? 0} left`)
            .join(', ')}. Please update your cart.`
        )
        return
      }
    }

    // 2. Create a 'pending' order
    const { data: order, error: insertError } = await supabase
      .from('orders')
      .insert({
        buyer_id: user?.id || null,
        buyer_name: name,
        buyer_email: email,
        buyer_phone: phone,
        shipping_address: address,
        subtotal,
        add_on_donation: addOnDonation,
        total,
        status: 'pending',
      })
      .select()
      .single()

    if (insertError) {
      setStatus('error')
      setErrorMsg('Could not start checkout. Please try again.')
      console.error(insertError)
      return
    }

    // 3. Insert order items (snapshotting product name/price at time of purchase)
    const orderItems = items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      variant_id: item.variant_id || null,
      product_name: item.name,
      variant_label: item.variant || null,
      price: item.price,
      quantity: item.quantity,
    }))
    const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
    if (itemsError) {
      setStatus('error')
      setErrorMsg('Could not save order items. Please try again.')
      console.error(itemsError)
      return
    }

    // 4. Open payment via the active provider
    paymentProvider.openCheckout({
      amount: total,
      name,
      email,
      phone,
      description: `Order #${order.id.slice(0, 8)}`,
      receiptId: order.id,
      onSuccess: async (result) => {
        // Call the atomic Postgres function instead of updating `orders`
        // directly — this checks and decrements stock in one transaction,
        // preventing overselling under concurrent purchases.
        const { data: rpcResult, error: rpcError } = await supabase.rpc('complete_order', {
          p_order_id: order.id,
          p_razorpay_payment_id: result.paymentId,
          p_razorpay_order_id: result.orderId,
        })

        if (rpcError || !rpcResult?.success) {
          // Payment succeeded with Razorpay but stock ran out or something
          // else failed — this needs manual follow-up (refund/contact buyer).
          // Flagging clearly rather than silently showing a false success.
          setStatus('error')
          setErrorMsg(
            rpcResult?.errors?.join(', ') ||
              'Payment succeeded but we could not confirm your order. Please contact us with your payment reference: ' +
                result.paymentId
          )
          console.error('complete_order failed:', rpcError, rpcResult)
          return
        }

        clearCart()
        navigate('/order-confirmation', { state: { orderId: order.id } })
      },
      onFailure: async (err) => {
        await supabase.from('orders').update({ status: 'cancelled' }).eq('id', order.id)
        setStatus('error')
        setErrorMsg(err.message || 'Payment failed. Please try again.')
      },
    })
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="mb-2 text-xl font-semibold text-gray-900">Your cart is empty</h1>
        <Link to="/store" className="text-brand-600 hover:underline">
          Browse the store
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Checkout</h1>

      {/* Cart summary */}
      <div className="mb-8 rounded-lg border border-gray-200">
        {items.map((item, i) => (
          <div
            key={`${item.product_id}-${item.variant_id}`}
            className={`flex items-center justify-between px-4 py-3 text-sm ${
              i !== items.length - 1 ? 'border-b border-gray-100' : ''
            }`}
          >
            <div>
              <span className="font-medium text-gray-900">{item.name}</span>
              {item.variant && <span className="text-gray-500"> ({item.variant})</span>}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center rounded-md border border-gray-300">
                <button
                  onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity - 1)}
                  className="px-2 py-1 text-gray-500 hover:text-gray-800"
                >
                  −
                </button>
                <span className="w-6 text-center">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.product_id, item.variant_id, item.quantity + 1)}
                  className="px-2 py-1 text-gray-500 hover:text-gray-800"
                >
                  +
                </button>
              </div>
              <span className="w-20 text-right text-gray-700">
                ₹{(item.price * item.quantity).toLocaleString('en-IN')}
              </span>
              <button
                onClick={() => removeItem(item.product_id, item.variant_id)}
                className="text-gray-400 hover:text-red-500"
                title="Remove"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add-on donation */}
      <div className="mb-8">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Add a donation? <span className="text-gray-400">(optional)</span>
        </label>
        <div className="grid grid-cols-4 gap-2">
          {ADD_ON_OPTIONS.map((amt) => (
            <button
              type="button"
              key={amt}
              onClick={() => setAddOnDonation(amt)}
              className={`rounded-md border py-2 text-sm font-medium ${
                addOnDonation === amt
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-gray-300 text-gray-700 hover:border-gray-400'
              }`}
            >
              {amt === 0 ? 'None' : `+₹${amt}`}
            </button>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="mb-8 space-y-1 border-t border-gray-200 pt-4 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>₹{subtotal.toLocaleString('en-IN')}</span>
        </div>
        {addOnDonation > 0 && (
          <div className="flex justify-between text-gray-600">
            <span>Add-on donation</span>
            <span>₹{addOnDonation.toLocaleString('en-IN')}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 text-base font-semibold text-gray-900">
          <span>Total</span>
          <span>₹{total.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Shipping form */}
      <form onSubmit={handleCheckout} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Full name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Phone</label>
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Shipping address</label>
          <textarea
            required
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        {status === 'error' && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{errorMsg}</div>
        )}

        <button
          type="submit"
          disabled={status === 'processing'}
          className="w-full rounded-md bg-brand-500 py-3 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {status === 'processing' ? 'Processing...' : `Pay ₹${total.toLocaleString('en-IN')}`}
        </button>
      </form>
    </div>
  )
}
