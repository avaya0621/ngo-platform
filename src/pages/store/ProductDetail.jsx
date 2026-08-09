import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useCart } from '../../context/CartContext'

export default function ProductDetail() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const { addItem } = useCart()

  const [product, setProduct] = useState(null)
  const [variants, setVariants] = useState([])
  const [selectedVariant, setSelectedVariant] = useState(null) // { id, variant_label, stock } or null
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    async function fetchProduct() {
      const [{ data: productData }, { data: variantData }] = await Promise.all([
        supabase.from('products').select('*').eq('id', productId).single(),
        supabase.from('product_variants').select('*').eq('product_id', productId),
      ])
      setProduct(productData)
      setVariants(variantData || [])
      if (variantData && variantData.length > 0) setSelectedVariant(variantData[0])
      setLoading(false)
    }
    fetchProduct()
  }, [productId])

  function handleAddToCart() {
    if (!product) return
    addItem(product, selectedVariant ? { id: selectedVariant.id, label: selectedVariant.variant_label } : null, quantity)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  if (loading) return <div className="px-6 py-16 text-center text-gray-400">Loading...</div>
  if (!product) return <div className="px-6 py-16 text-center text-gray-400">Product not found.</div>

  const outOfStock = variants.length > 0 && variants.every((v) => v.stock <= 0)
  // Cap quantity at whatever stock is available for the selected variant.
  // If the product has no variants at all, we have no stock number to cap
  // against here (product-level stock isn't tracked) — default to a
  // sane upper bound of 99 in that case.
  const maxQuantity = variants.length > 0 ? Math.max(0, selectedVariant?.stock || 0) : 99

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <div className="flex aspect-square items-center justify-center rounded-lg bg-gray-50 text-gray-300">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="h-full w-full rounded-lg object-cover" />
          ) : (
            <span>No image</span>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{product.name}</h1>
          <p className="mt-2 text-xl text-brand-600">₹{Number(product.price).toLocaleString('en-IN')}</p>
          <p className="mt-4 text-gray-600">{product.description}</p>

          {variants.length > 0 && (
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">Select option</label>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    disabled={v.stock <= 0}
                    onClick={() => {
                      setSelectedVariant(v)
                      setQuantity(1)
                    }}
                    className={`rounded-md border px-4 py-2 text-sm font-medium ${
                      selectedVariant?.id === v.id
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    } ${v.stock <= 0 ? 'cursor-not-allowed opacity-40' : ''}`}
                  >
                    {v.variant_label}
                    {v.stock <= 0 ? ' (out of stock)' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">Quantity</label>
            <div className="flex w-32 items-center rounded-md border border-gray-300">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-gray-500 hover:text-gray-800"
              >
                −
              </button>
              <span className="flex-1 text-center text-sm">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={quantity >= maxQuantity}
                className="px-3 py-2 text-gray-500 hover:text-gray-800 disabled:opacity-30"
              >
                +
              </button>
            </div>
            {maxQuantity > 0 && maxQuantity <= 5 && (
              <p className="mt-1 text-xs text-gray-400">Only {maxQuantity} left in stock</p>
            )}
          </div>

          {outOfStock ? (
            <div className="mt-8 rounded-md bg-gray-100 px-4 py-3 text-center text-sm text-gray-500">
              Out of stock
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              className="mt-8 w-full rounded-md bg-brand-500 py-3 font-medium text-white hover:bg-brand-600"
            >
              {added ? 'Added ✓' : 'Add to Cart'}
            </button>
          )}

          {added && (
            <button
              onClick={() => navigate('/checkout')}
              className="mt-3 w-full rounded-md border border-brand-500 py-3 font-medium text-brand-600 hover:bg-brand-50"
            >
              Go to Checkout
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
