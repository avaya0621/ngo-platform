export default function Store() {
  // TODO: fetch `products` from Supabase, render grid with image/name/price
  // Link each card to /store/:productId
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">Merch Store</h1>
      <p className="mb-8 text-gray-500">100% of proceeds support our hostels.</p>
      <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
        Product grid goes here
      </div>
    </div>
  )
}
