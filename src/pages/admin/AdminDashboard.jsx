import { useAuth } from '../../context/AuthContext'

export default function AdminDashboard() {
  const { signOut } = useAuth()
  // TODO: tabs/sections for:
  // - Donations overview (total raised, recent donations, export)
  // - CSR inquiries list
  // - Product management (add/edit/stock)
  // - Order management (mark shipped/delivered)
  // - Content management (impact numbers, gallery, blog)
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
        <button onClick={signOut} className="text-sm text-gray-500 hover:text-gray-800">Sign out</button>
      </div>
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
        Donations, CSR inquiries, products, orders, analytics go here
      </div>
    </div>
  )
}
