import { createContext, useContext, useState, useMemo } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  // items: [{ product_id, name, price, image, variant (size/color), quantity }]
  const [items, setItems] = useState([])
  const [addOnDonation, setAddOnDonation] = useState(0) // optional round-up/add-on at checkout

  function addItem(product, variant, quantity = 1) {
    // variant is now { id, label } or null for products with no variants
    const variantId = variant?.id ?? null
    const variantLabel = variant?.label ?? null

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.product_id === product.id && i.variant_id === variantId
      )
      if (existingIndex > -1) {
        const updated = [...prev]
        updated[existingIndex].quantity += quantity
        return updated
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          price: product.price,
          image: product.image_url,
          variant_id: variantId,
          variant: variantLabel,
          quantity,
        },
      ]
    })
  }

  function updateQuantity(product_id, variant_id, quantity) {
    setItems((prev) =>
      prev
        .map((i) =>
          i.product_id === product_id && i.variant_id === variant_id ? { ...i, quantity } : i
        )
        .filter((i) => i.quantity > 0)
    )
  }

  function removeItem(product_id, variant_id) {
    setItems((prev) => prev.filter((i) => !(i.product_id === product_id && i.variant_id === variant_id)))
  }

  function clearCart() {
    setItems([])
    setAddOnDonation(0)
  }

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  )
  const total = subtotal + (addOnDonation || 0)

  const value = {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    addOnDonation,
    setAddOnDonation,
    subtotal,
    total,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
