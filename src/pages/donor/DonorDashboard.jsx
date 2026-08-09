import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { generateDonationReceipt } from '../../utils/generateReceipt'

export default function DonorDashboard() {
  const { profile, user, signOut } = useAuth()
  const [donations, setDonations] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    async function fetchData() {
      const [donationsRes, ordersRes] = await Promise.all([
        supabase
          .from('donations')
          .select('*')
          .eq('donor_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('buyer_id', user.id)
          .order('created_at', { ascending: false }),
      ])
      setDonations(donationsRes.data || [])
      setOrders(ordersRes.data || [])
      setLoading(false)
    }
    fetchData()
  }, [user])

  function redownloadReceipt(donation) {
    const doc = generateDonationReceipt({
      receiptNumber: donation.receipt_number,
      donorName: donation.donor_name,
      donorEmail: donation.donor_email,
      donorPan: donation.donor_pan,
      amount: donation.amount,
      paymentId: donation.razorpay_payment_id,
      date: donation.created_at,
    })
    doc.save(`Donation-Receipt-${donation.receipt_number?.replace(/\//g, '-') || donation.id.slice(0, 8)}.pdf`)
  }

  const totalDonated = donations
    .filter((d) => d.status === 'completed')
    .reduce((sum, d) => sum + Number(d.amount), 0)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Welcome, {profile?.full_name || 'Donor'}
            </h1>
            {totalDonated > 0 && (
              <p className="text-sm text-gray-500">
                Total contributed: ₹{totalDonated.toLocaleString('en-IN')}
              </p>
            )}
          </div>
          <button onClick={signOut} className="text-sm text-gray-500 hover:text-gray-800">
            Sign out
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-8 p-6">
        {/* Donation history */}
        <section>
          <h2 className="mb-3 text-lg font-medium text-gray-900">Your Donations</h2>
          {loading ? (
            <div className="text-gray-400">Loading...</div>
          ) : donations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
              No donations yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
              {donations.map((d, i) => (
                <div
                  key={d.id}
                  className={`flex items-center justify-between px-4 py-3 text-sm ${
                    i !== donations.length - 1 ? 'border-b border-gray-100' : ''
                  }`}
                >
                  <div>
                    <span className="font-medium text-gray-900">
                      ₹{Number(d.amount).toLocaleString('en-IN')}
                    </span>
                    <span className="ml-2 text-gray-400">
                      {new Date(d.created_at).toLocaleDateString('en-IN')} ·{' '}
                      {d.frequency === 'monthly' ? 'Monthly' : 'One-time'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={d.status} />
                    {d.status === 'completed' && d.receipt_number && (
                      <button
                        onClick={() => redownloadReceipt(d)}
                        className="text-brand-600 hover:underline"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Order history */}
        <section>
          <h2 className="mb-3 text-lg font-medium text-gray-900">Your Orders</h2>
          {loading ? (
            <div className="text-gray-400">Loading...</div>
          ) : orders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
              No orders yet.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="rounded-lg border border-gray-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">
                      Order #{o.id.slice(0, 8)} · {new Date(o.created_at).toLocaleDateString('en-IN')}
                    </span>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-2 space-y-1 text-sm text-gray-700">
                    {(o.order_items || []).map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>
                          {item.product_name}
                          {item.variant_label ? ` (${item.variant_label})` : ''} × {item.quantity}
                        </span>
                        <span>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-gray-100 pt-2 text-right text-sm font-medium text-gray-900">
                    Total: ₹{Number(o.total).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const colors = {
    completed: 'bg-green-50 text-green-700',
    paid: 'bg-green-50 text-green-700',
    delivered: 'bg-green-50 text-green-700',
    pending: 'bg-yellow-50 text-yellow-700',
    shipped: 'bg-blue-50 text-blue-700',
    failed: 'bg-red-50 text-red-700',
    cancelled: 'bg-red-50 text-red-700',
  }
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs capitalize ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  )
}
