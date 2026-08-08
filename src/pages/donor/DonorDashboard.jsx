import { useAuth } from '../../context/AuthContext'

export default function DonorDashboard() {
  const { profile, signOut } = useAuth()
  // TODO: fetch this donor's `donations` + `orders`, list with downloadable receipts
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Welcome, {profile?.full_name || 'Donor'}</h1>
        <button onClick={signOut} className="text-sm text-gray-500 hover:text-gray-800">Sign out</button>
      </div>
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
        Donation history + receipts + order history go here
      </div>
    </div>
  )
}
