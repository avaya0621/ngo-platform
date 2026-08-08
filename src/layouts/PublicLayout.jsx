import { Link, Outlet } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

export default function PublicLayout() {
  const { itemCount } = useCart()
  const { session, profile } = useAuth()

  return (
    <div className="min-h-screen bg-white">
      <nav className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
        <Link to="/" className="font-semibold text-gray-900">
          {/* TODO: replace with real NGO name/logo */}
          NGO Name
        </Link>
        <div className="flex items-center gap-6 text-sm text-gray-600">
          <Link to="/store" className="hover:text-gray-900">Store</Link>
          <Link to="/donate" className="hover:text-gray-900">Donate</Link>
          <Link to="/csr" className="hover:text-gray-900">CSR Partnerships</Link>
          <Link to="/checkout" className="relative hover:text-gray-900">
            <ShoppingCart size={18} />
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[10px] text-white">
                {itemCount}
              </span>
            )}
          </Link>
          {session ? (
            <Link
              to={profile?.role === 'admin' ? '/admin' : '/dashboard'}
              className="rounded-md bg-brand-500 px-4 py-2 text-white hover:bg-brand-600"
            >
              Dashboard
            </Link>
          ) : (
            <Link to="/login" className="rounded-md bg-brand-500 px-4 py-2 text-white hover:bg-brand-600">
              Sign in
            </Link>
          )}
        </div>
      </nav>
      <Outlet />
    </div>
  )
}
