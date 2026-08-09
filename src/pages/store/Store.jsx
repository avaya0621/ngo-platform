import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function Store() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchProducts() {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) {
        setError('Could not load products.')
        console.error(error)
      } else {
        setProducts(data)
      }
      setLoading(false)
    }
    fetchProducts()
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Merch Store</h1>
      <p className="mb-8 text-gray-500">100% of proceeds support our hostels.</p>

      {loading && <div className="text-gray-400">Loading products...</div>}
      {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>}

      {!loading && !error && products.length === 0 && (
        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
          No products yet. Add some via Supabase Table Editor or the seed script.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <Link
            key={product.id}
            to={`/store/${product.id}`}
            className="group overflow-hidden rounded-lg border border-gray-200 transition hover:shadow-md"
          >
            <div className="flex aspect-square items-center justify-center bg-gray-50 text-gray-300">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm">No image</span>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-medium text-gray-900 group-hover:text-brand-600">{product.name}</h3>
              <p className="mt-1 text-sm text-gray-500">₹{Number(product.price).toLocaleString('en-IN')}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
