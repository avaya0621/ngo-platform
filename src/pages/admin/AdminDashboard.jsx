import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'

const TABS = ['Overview', 'Donations', 'Orders', 'CSR Inquiries', 'Products', 'Content']

export default function AdminDashboard() {
  const { signOut } = useAuth()
  const [activeTab, setActiveTab] = useState('Overview')

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
          <button onClick={signOut} className="text-sm text-gray-500 hover:text-gray-800">
            Sign out
          </button>
        </div>
        <div className="mt-4 flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-4 py-2 text-sm font-medium ${
                activeTab === tab ? 'bg-brand-50 text-brand-700' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {activeTab === 'Overview' && <OverviewTab />}
        {activeTab === 'Donations' && <DonationsTab />}
        {activeTab === 'Orders' && <OrdersTab />}
        {activeTab === 'CSR Inquiries' && <CsrTab />}
        {activeTab === 'Products' && <ProductsTab />}
        {activeTab === 'Content' && <ContentTab />}
      </div>
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  )
}

function OverviewTab() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    async function fetchStats() {
      const [donations, orders, csr] = await Promise.all([
        supabase.from('donations').select('amount, status').eq('status', 'completed'),
        supabase.from('orders').select('total, status').eq('status', 'paid'),
        supabase.from('csr_inquiries').select('id', { count: 'exact', head: true }),
      ])

      const totalDonations = (donations.data || []).reduce((sum, d) => sum + Number(d.amount), 0)
      const totalOrders = (orders.data || []).reduce((sum, o) => sum + Number(o.total), 0)

      setStats({
        totalDonations,
        donationCount: donations.data?.length || 0,
        totalOrders,
        orderCount: orders.data?.length || 0,
        csrCount: csr.count || 0,
      })
    }
    fetchStats()
  }, [])

  if (!stats) return <div className="text-gray-400">Loading...</div>

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Total Donations" value={`₹${stats.totalDonations.toLocaleString('en-IN')}`} />
      <StatCard label="Completed Donations" value={stats.donationCount} />
      <StatCard label="Merch Revenue" value={`₹${stats.totalOrders.toLocaleString('en-IN')}`} />
      <StatCard label="CSR Inquiries" value={stats.csrCount} />
    </div>
  )
}

function DonationsTab() {
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDonations() {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) console.error(error)
      setDonations(data || [])
      setLoading(false)
    }
    fetchDonations()
  }, [])

  if (loading) return <div className="text-gray-400">Loading...</div>

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-left text-gray-500">
          <tr>
            <th className="px-4 py-3">Donor</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Frequency</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Receipt No.</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody>
          {donations.map((d) => (
            <tr key={d.id} className="border-b border-gray-100">
              <td className="px-4 py-3">
                <div className="font-medium text-gray-900">{d.donor_name}</div>
                <div className="text-gray-400">{d.donor_email}</div>
              </td>
              <td className="px-4 py-3">₹{Number(d.amount).toLocaleString('en-IN')}</td>
              <td className="px-4 py-3 capitalize">{d.frequency.replace('_', ' ')}</td>
              <td className="px-4 py-3">
                <StatusBadge status={d.status} />
              </td>
              <td className="px-4 py-3 text-gray-500">{d.receipt_number || '—'}</td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(d.created_at).toLocaleDateString('en-IN')}
              </td>
            </tr>
          ))}
          {donations.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                No donations yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrders()
  }, [])

  async function fetchOrders() {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
    if (error) console.error(error)
    setOrders(data || [])
    setLoading(false)
  }

  async function updateStatus(orderId, newStatus) {
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId)
    fetchOrders()
  }

  if (loading) return <div className="text-gray-400">Loading...</div>

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-left text-gray-500">
          <tr>
            <th className="px-4 py-3">Buyer</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-gray-100">
              <td className="px-4 py-3">
                <div className="font-medium text-gray-900">{o.buyer_name}</div>
                <div className="text-gray-400">{o.buyer_email}</div>
              </td>
              <td className="px-4 py-3">₹{Number(o.total).toLocaleString('en-IN')}</td>
              <td className="px-4 py-3">
                <StatusBadge status={o.status} />
              </td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(o.created_at).toLocaleDateString('en-IN')}
              </td>
              <td className="px-4 py-3">
                {o.status === 'paid' && (
                  <button
                    onClick={() => updateStatus(o.id, 'shipped')}
                    className="text-brand-600 hover:underline"
                  >
                    Mark Shipped
                  </button>
                )}
                {o.status === 'shipped' && (
                  <button
                    onClick={() => updateStatus(o.id, 'delivered')}
                    className="text-brand-600 hover:underline"
                  >
                    Mark Delivered
                  </button>
                )}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                No orders yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function CsrTab() {
  const [inquiries, setInquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchInquiries()
  }, [])

  async function fetchInquiries() {
    const { data, error } = await supabase
      .from('csr_inquiries')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) console.error(error)
    setInquiries(data || [])
    setLoading(false)
  }

  async function updateStatus(id, newStatus) {
    await supabase.from('csr_inquiries').update({ status: newStatus }).eq('id', id)
    fetchInquiries()
  }

  if (loading) return <div className="text-gray-400">Loading...</div>

  return (
    <div className="space-y-3">
      {inquiries.map((inq) => (
        <div key={inq.id} className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-medium text-gray-900">{inq.company_name}</h3>
              <p className="text-sm text-gray-500">
                {inq.contact_name} · {inq.contact_email}
                {inq.contact_phone ? ` · ${inq.contact_phone}` : ''}
              </p>
            </div>
            <select
              value={inq.status}
              onChange={(e) => updateStatus(inq.id, e.target.value)}
              className="rounded-md border border-gray-300 px-2 py-1 text-sm"
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="in_discussion">In Discussion</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          {inq.budget_range && (
            <p className="mt-2 text-sm text-gray-500">Budget: {inq.budget_range}</p>
          )}
          {inq.message && <p className="mt-2 text-sm text-gray-700">{inq.message}</p>}
        </div>
      ))}
      {inquiries.length === 0 && (
        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
          No CSR inquiries yet.
        </div>
      )}
    </div>
  )
}

function ProductsTab() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', price: '', category: '' })

  useEffect(() => {
    fetchProducts()
  }, [])

  async function fetchProducts() {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (error) console.error(error)
    setProducts(data || [])
    setLoading(false)
  }

  async function handleAddProduct(e) {
    e.preventDefault()
    const { error } = await supabase.from('products').insert({
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      is_active: true,
    })
    if (error) {
      console.error(error)
      return
    }
    setForm({ name: '', description: '', price: '', category: '' })
    setShowForm(false)
    fetchProducts()
  }

  async function toggleActive(product) {
    await supabase.from('products').update({ is_active: !product.is_active }).eq('id', product.id)
    fetchProducts()
  }

  if (loading) return <div className="text-gray-400">Loading...</div>

  return (
    <div>
      <button
        onClick={() => setShowForm((s) => !s)}
        className="mb-4 rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
      >
        {showForm ? 'Cancel' : '+ Add Product'}
      </button>

      {showForm && (
        <form onSubmit={handleAddProduct} className="mb-6 grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-2">
          <input
            required
            placeholder="Product name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Price (₹)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm sm:col-span-2"
            rows={2}
          />
          <button
            type="submit"
            className="rounded-md bg-brand-500 py-2 text-sm font-medium text-white hover:bg-brand-600 sm:col-span-2"
          >
            Save Product
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <div key={p.id} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between">
              <h3 className="font-medium text-gray-900">{p.name}</h3>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  p.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}
              >
                {p.is_active ? 'Active' : 'Hidden'}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500">₹{Number(p.price).toLocaleString('en-IN')}</p>
            <button
              onClick={() => toggleActive(p)}
              className="mt-3 text-sm text-brand-600 hover:underline"
            >
              {p.is_active ? 'Hide from store' : 'Show in store'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function ContentTab() {
  const [stats, setStats] = useState([])
  const [gallery, setGallery] = useState([])
  const [loading, setLoading] = useState(true)
  const [statForm, setStatForm] = useState({ label: '', value: '' })
  const [galleryForm, setGalleryForm] = useState({ image_url: '', caption: '' })

  useEffect(() => {
    fetchContent()
  }, [])

  async function fetchContent() {
    const [statsRes, galleryRes] = await Promise.all([
      supabase.from('impact_stats').select('*').order('display_order'),
      supabase.from('gallery_items').select('*').order('display_order'),
    ])
    setStats(statsRes.data || [])
    setGallery(galleryRes.data || [])
    setLoading(false)
  }

  async function addStat(e) {
    e.preventDefault()
    if (!statForm.label || !statForm.value) return
    await supabase.from('impact_stats').insert({
      label: statForm.label,
      value: statForm.value,
      display_order: stats.length,
    })
    setStatForm({ label: '', value: '' })
    fetchContent()
  }

  async function deleteStat(id) {
    await supabase.from('impact_stats').delete().eq('id', id)
    fetchContent()
  }

  async function addGalleryItem(e) {
    e.preventDefault()
    if (!galleryForm.image_url) return
    await supabase.from('gallery_items').insert({
      image_url: galleryForm.image_url,
      caption: galleryForm.caption,
      display_order: gallery.length,
    })
    setGalleryForm({ image_url: '', caption: '' })
    fetchContent()
  }

  async function deleteGalleryItem(id) {
    await supabase.from('gallery_items').delete().eq('id', id)
    fetchContent()
  }

  if (loading) return <div className="text-gray-400">Loading...</div>

  return (
    <div className="space-y-10">
      {/* Impact stats */}
      <div>
        <h2 className="mb-3 text-lg font-medium text-gray-900">
          Impact Stats <span className="text-sm font-normal text-gray-400">(shown on homepage)</span>
        </h2>
        <div className="mb-4 space-y-2">
          {stats.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-4 py-2 text-sm">
              <span>
                <strong>{s.value}</strong> — {s.label}
              </span>
              <button onClick={() => deleteStat(s.id)} className="text-red-500 hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addStat} className="flex gap-2">
          <input
            placeholder="Value (e.g. 500+)"
            value={statForm.value}
            onChange={(e) => setStatForm({ ...statForm, value: e.target.value })}
            className="w-40 rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Label (e.g. Students Supported)"
            value={statForm.label}
            onChange={(e) => setStatForm({ ...statForm, label: e.target.value })}
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Add
          </button>
        </form>
      </div>

      {/* Gallery */}
      <div>
        <h2 className="mb-3 text-lg font-medium text-gray-900">
          Gallery <span className="text-sm font-normal text-gray-400">(shown on homepage)</span>
        </h2>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gallery.map((g) => (
            <div key={g.id} className="relative overflow-hidden rounded-md border border-gray-200">
              <img src={g.image_url} alt={g.caption || ''} className="aspect-square w-full object-cover" />
              <button
                onClick={() => deleteGalleryItem(g.id)}
                className="absolute right-1 top-1 rounded-full bg-white/90 px-2 py-0.5 text-xs text-red-500 hover:bg-white"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addGalleryItem} className="flex gap-2">
          <input
            placeholder="Image URL"
            value={galleryForm.image_url}
            onChange={(e) => setGalleryForm({ ...galleryForm, image_url: e.target.value })}
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Caption (optional)"
            value={galleryForm.caption}
            onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
            className="w-48 rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600">
            Add
          </button>
        </form>
        <p className="mt-2 text-xs text-gray-400">
          Tip: upload images to Supabase Storage (or any image host) first, then paste the public URL here.
        </p>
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
