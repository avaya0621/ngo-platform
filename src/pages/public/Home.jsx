import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function Home() {
  const [stats, setStats] = useState([])
  const [gallery, setGallery] = useState([])

  useEffect(() => {
    async function fetchContent() {
      const [statsRes, galleryRes] = await Promise.all([
        supabase.from('impact_stats').select('*').order('display_order'),
        supabase.from('gallery_items').select('*').order('display_order').limit(6),
      ])
      setStats(statsRes.data || [])
      setGallery(galleryRes.data || [])
    }
    fetchContent()
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="bg-brand-50 px-6 py-20 text-center">
        <h1 className="mx-auto max-w-2xl text-3xl font-bold text-gray-900">
          Building homes and futures for economically weaker students
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-gray-600">
          {/* TODO: replace with real NGO mission statement */}
          [NGO mission statement goes here — replace with real content]
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/donate" className="rounded-md bg-brand-500 px-6 py-3 font-medium text-white hover:bg-brand-600">
            Donate Now
          </Link>
          <Link to="/store" className="rounded-md border border-brand-500 px-6 py-3 font-medium text-brand-600 hover:bg-brand-50">
            Shop Merch
          </Link>
        </div>
      </section>

      {/* Impact stats — pulled live from Supabase `impact_stats` table.
          Admin can edit these via Table Editor (or build an Admin tab
          for it later) without touching code. */}
      {stats.length > 0 && (
        <section className="border-b border-gray-100 px-6 py-14">
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 text-center sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.id}>
                <p className="text-3xl font-bold text-brand-600">{stat.value}</p>
                <p className="mt-1 text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Gallery — pulled live from `gallery_items` table */}
      {gallery.length > 0 && (
        <section className="px-6 py-14">
          <h2 className="mb-8 text-center text-2xl font-semibold text-gray-900">Our Impact in Photos</h2>
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3">
            {gallery.map((item) => (
              <div key={item.id} className="aspect-square overflow-hidden rounded-lg bg-gray-100">
                <img src={item.image_url} alt={item.caption || ''} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CSR teaser */}
      <section className="bg-gray-50 px-6 py-14 text-center">
        <h2 className="text-xl font-semibold text-gray-900">Looking to fulfill your CSR mandate?</h2>
        <p className="mx-auto mt-2 max-w-lg text-gray-600">
          Partner with us for measurable, transparent impact under Section 135 of the Companies Act.
        </p>
        <Link to="/csr" className="mt-5 inline-block rounded-md bg-brand-500 px-6 py-3 font-medium text-white hover:bg-brand-600">
          Explore CSR Partnerships
        </Link>
      </section>
    </div>
  )
}
