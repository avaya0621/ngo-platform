import { useState } from 'react'
import { paymentProvider } from '../../lib/payments'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { generateDonationReceipt, generateReceiptNumber } from '../../utils/generateReceipt'

const PRESET_AMOUNTS = [500, 1000, 2500, 5000]

export default function Donate() {
  const { user } = useAuth()
  const [amount, setAmount] = useState(1000)
  const [customAmount, setCustomAmount] = useState('')
  const [frequency, setFrequency] = useState('one_time')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [pan, setPan] = useState('')
  const [status, setStatus] = useState(null) // null | 'processing' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('')
  const [receiptDoc, setReceiptDoc] = useState(null)
  const [receiptNumber, setReceiptNumber] = useState('')

  const finalAmount = customAmount ? Number(customAmount) : amount

  async function handleDonate(e) {
    e.preventDefault()
    if (!finalAmount || finalAmount <= 0) return
    setStatus('processing')
    setErrorMsg('')

    // 1. Create a 'pending' donation row first so we have a record even if payment fails
    const { data: donation, error: insertError } = await supabase
      .from('donations')
      .insert({
        donor_id: user?.id || null,
        donor_name: name,
        donor_email: email,
        donor_pan: pan || null,
        amount: finalAmount,
        frequency,
        status: 'pending',
      })
      .select()
      .single()

    if (insertError) {
      setStatus('error')
      setErrorMsg('Could not start donation. Please try again.')
      console.error(insertError)
      return
    }

    // 2. Open checkout via whichever provider is active (see src/lib/payments)
    //    — this component doesn't know or care if it's Razorpay/Cashfree/etc.
    paymentProvider.openCheckout({
      amount: finalAmount,
      name,
      email,
      phone,
      description: `Donation${frequency === 'monthly' ? ' (Monthly)' : ''}`,
      receiptId: donation.id,
      onSuccess: async (result) => {
        const receiptNumber = generateReceiptNumber()

        await supabase
          .from('donations')
          .update({
            status: 'completed',
            razorpay_payment_id: result.paymentId,
            razorpay_order_id: result.orderId,
            receipt_number: receiptNumber,
          })
          .eq('id', donation.id)

        // Generate the PDF client-side and keep it in state so the
        // success screen can offer a download button.
        const doc = generateDonationReceipt({
          receiptNumber,
          donorName: name,
          donorEmail: email,
          donorPan: pan || null,
          amount: finalAmount,
          paymentId: result.paymentId,
          date: new Date(),
        })
        setReceiptDoc(doc)
        setReceiptNumber(receiptNumber)
        setStatus('success')
      },
      onFailure: async (err) => {
        await supabase.from('donations').update({ status: 'failed' }).eq('id', donation.id)
        setStatus('error')
        setErrorMsg(err.message || 'Payment failed. Please try again.')
      },
    })
  }

  if (status === 'success') {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="mb-2 text-2xl font-semibold text-gray-900">Thank you! 🙏</h1>
        <p className="mb-6 text-gray-600">
          Your donation of ₹{finalAmount.toLocaleString('en-IN')} was received. Receipt No:{' '}
          {receiptNumber}
        </p>
        {receiptDoc && (
          <button
            onClick={() => receiptDoc.save(`Donation-Receipt-${receiptNumber.replace(/\//g, '-')}.pdf`)}
            className="rounded-md bg-brand-500 px-6 py-3 font-medium text-white hover:bg-brand-600"
          >
            Download 80G Receipt (PDF)
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Make a Donation</h1>
      <p className="mb-8 text-gray-500">
        Every contribution helps a student get a safe place to live and study.
      </p>

      <form onSubmit={handleDonate} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">Amount (₹)</label>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                type="button"
                key={amt}
                onClick={() => {
                  setAmount(amt)
                  setCustomAmount('')
                }}
                className={`rounded-md border py-2 text-sm font-medium ${
                  !customAmount && amount === amt
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-300 text-gray-700 hover:border-gray-400'
                }`}
              >
                ₹{amt}
              </button>
            ))}
          </div>
          <input
            type="number"
            min="1"
            placeholder="Custom amount"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">Frequency</label>
          <div className="flex gap-2">
            {['one_time', 'monthly'].map((f) => (
              <button
                type="button"
                key={f}
                onClick={() => setFrequency(f)}
                className={`flex-1 rounded-md border py-2 text-sm font-medium ${
                  frequency === f
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-300 text-gray-700 hover:border-gray-400'
                }`}
              >
                {f === 'one_time' ? 'One-time' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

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
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            PAN <span className="text-gray-400">(optional, needed for 80G above ₹2,000)</span>
          </label>
          <input
            value={pan}
            onChange={(e) => setPan(e.target.value.toUpperCase())}
            maxLength={10}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm uppercase focus:border-brand-500 focus:outline-none"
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
          {status === 'processing' ? 'Processing...' : `Donate ₹${finalAmount || 0}`}
        </button>
      </form>

      {/* TODO: Add a static UPI QR code image below as a no-gateway fallback option */}
    </div>
  )
}
