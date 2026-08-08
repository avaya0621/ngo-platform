import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div>
      {/* TODO: Hero section - mission statement, hero image, CTA buttons (Donate / Shop / Partner) */}
      <section className="bg-brand-50 px-6 py-20 text-center">
        <h1 className="mx-auto max-w-2xl text-3xl font-bold text-gray-900">
          Building homes and futures for economically weaker students
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-gray-600">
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

      {/* TODO: Impact stats - hostels built, students supported, funds raised */}
      {/* TODO: Photo gallery of hostels/residents (with consent) */}
      {/* TODO: CSR partnership teaser section linking to /csr */}
      {/* TODO: Recent blog/news updates */}
    </div>
  )
}
