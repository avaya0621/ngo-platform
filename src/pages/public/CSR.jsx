import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

const BUDGET_RANGES = ['Under ₹1L', '₹1L – ₹5L', '₹5L – ₹25L', '₹25L+', 'Not sure yet']

export default function CSR() {
  const [companyName, setCompanyName] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [budgetRange, setBudgetRange] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState(null) // null | 'submitting' | 'success' | 'error'

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('submitting')

    const { error } = await supabase.from('csr_inquiries').insert({
      company_name: companyName,
      contact_name: contactName,
      contact_email: contactEmail,
      contact_phone: contactPhone || null,
      budget_range: budgetRange || null,
      message: message || null,
      status: 'new',
    })

    if (error) {
      console.error(error)
      setStatus('error')
      return
    }
    setStatus('success')
  }

  if (status === 'success') {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="mb-2 text-2xl font-semibold text-gray-900">Thank you for reaching out!</h1>
        <p className="text-gray-600">
          Our team will get back to you within 2–3 business days to discuss a CSR partnership.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">CSR Partnerships</h1>
      <p className="mb-8 text-gray-500">
        Partner with us to fulfill your CSR obligations under Section 135 of the Companies Act,
        2013 — while creating real, measurable impact for economically weaker students.
      </p>

      <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* TODO: replace with real impact numbers */}
        <div className="rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-2xl font-semibold text-brand-600">[X]</p>
          <p className="text-sm text-gray-500">Hostels built</p>
        </div>
        <div className="rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-2xl font-semibold text-brand-600">[X]</p>
          <p className="text-sm text-gray-500">Students supported</p>
        </div>
        <div className="rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-2xl font-semibold text-brand-600">80G / 12A</p>
          <p className="text-sm text-gray-500">Registered & compliant</p>
        </div>
      </div>

      {/* TODO: partner logos showcase, downloadable 12A/80G/annual report docs */}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-2 text-lg font-medium text-gray-900">Start a conversation</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Company name</label>
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Contact person</label>
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Phone</label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Approximate CSR budget</label>
          <select
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">Select a range</option>
            {BUDGET_RANGES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Message</label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us about your CSR goals or ask any questions..."
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        {status === 'error' && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
            Something went wrong. Please try again.
          </div>
        )}

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="w-full rounded-md bg-brand-500 py-3 font-medium text-white hover:bg-brand-600 disabled:opacity-50 sm:w-auto sm:px-8"
        >
          {status === 'submitting' ? 'Submitting...' : 'Submit Inquiry'}
        </button>
      </form>
    </div>
  )
}
