import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * Wrap admin-only routes with this.
 * Usage: <ProtectedRoute allowedRoles={['admin']}><AdminPage /></ProtectedRoute>
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(profile?.role)) {
    return <Navigate to="/" replace />
  }

  return children
}
