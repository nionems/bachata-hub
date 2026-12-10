import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'

export const revalidate = 604800 // refresh product images weekly

interface ShopifyProduct {
  id: number
  title: string
  handle: string
  images: { src: string; alt: string | null }[]
  variants: { price: string }[]
}

async function fetchProducts(storeUrl: string, limit = 3): Promise<ShopifyProduct[]> {
  try {
    const res = await fetch(`${storeUrl}/products.json?limit=${limit}`, {
      next: { revalidate: 604800 },
    })
    if (!res.ok) return []
    const data = await res.json()
    return data.products ?? []
  } catch {
    return []
  }
}

export const metadata: Metadata = {
  title: 'Bachata Shoes Australia - Buy & Sell Dance Shoes',
  description: 'Find the best bachata and latin dance shoes in Australia. Buy new or second-hand dancing shoes from top brands like Bailaz, Pulse and Fuego. Use code BACHATAAU for a discount.',
  keywords: [
    'bachata shoes', 'bachata shoes australia', 'dancing shoes australia',
    'latin dance shoes', 'latin dance shoes australia', 'dance shoes australia',
    'bachata heels', 'dance shoes sydney', 'dance shoes melbourne',
    'bailaz shoes', 'pulse dance shoes', 'fuego dance shoes',
    'second hand dance shoes', 'buy dance shoes australia',
  ],
  alternates: {
    canonical: '/bachata-shoes',
  },
  openGraph: {
    title: 'Bachata Shoes Australia - Buy & Sell Dance Shoes',
    description: 'Find the best bachata and latin dance shoes in Australia. New and second-hand from top brands.',
    url: 'https://bachata.au/bachata-shoes',
  },
}

const PULSE_URL = 'https://www.pulsedanceshoes.com.au/discount/BACHATAAU?redirect=/collections/bachata-dance-sneakers-premium-shoes-for-bachata-dancers&sca_ref=8956627.gPEuv2OI8D&utm_source=standard-affiliate-commission&utm_medium=232543&utm_campaign=lionel-coevoet&utm_term=8956627'
const BAILAZ_URL = 'https://dancesneakersaustralia.com.au/?dt_id=2387970'
const FUEGO_URL = 'https://fuegodance.com/?rfsn=8658985.03b004&utm_source=refersion&utm_medium=affiliate&utm_campaign=8658985.03b004'

const FEATURED_SHOES = [
  // Bailaz
  {
    brand: 'Bailaz',
    model: 'Black Heels',
    tagline: '3" Latin Heel',
    affiliateUrl: BAILAZ_URL,
    imagePlaceholder: 'bg-gray-900',
    textColor: 'text-white',
    accentColor: 'text-amber-400',
    btnColor: 'bg-amber-700 hover:bg-amber-800',
  },
  {
    brand: 'Bailaz',
    model: 'Nude Heels',
    tagline: '2.5" Latin Heel',
    affiliateUrl: BAILAZ_URL,
    imagePlaceholder: 'bg-amber-50',
    textColor: 'text-gray-800',
    accentColor: 'text-amber-700',
    btnColor: 'bg-amber-700 hover:bg-amber-800',
  },
  {
    brand: 'Bailaz',
    model: 'Dance Sneakers',
    tagline: 'Flat — All Levels',
    affiliateUrl: BAILAZ_URL,
    imagePlaceholder: 'bg-amber-100',
    textColor: 'text-gray-800',
    accentColor: 'text-amber-700',
    btnColor: 'bg-amber-700 hover:bg-amber-800',
  },
  // Pulse
  {
    brand: 'Pulse',
    model: 'Black Sneakers',
    tagline: 'Bachata Sneaker',
    affiliateUrl: PULSE_URL,
    imagePlaceholder: 'bg-gray-800',
    textColor: 'text-white',
    accentColor: 'text-emerald-400',
    btnColor: 'bg-emerald-600 hover:bg-emerald-700',
  },
  {
    brand: 'Pulse',
    model: 'White Sneakers',
    tagline: 'Bachata Sneaker',
    affiliateUrl: PULSE_URL,
    imagePlaceholder: 'bg-gray-100',
    textColor: 'text-gray-800',
    accentColor: 'text-emerald-700',
    btnColor: 'bg-emerald-600 hover:bg-emerald-700',
  },
  {
    brand: 'Pulse',
    model: 'Classic Heels',
    tagline: '3" Latin Heel',
    affiliateUrl: PULSE_URL,
    imagePlaceholder: 'bg-emerald-50',
    textColor: 'text-gray-800',
    accentColor: 'text-emerald-700',
    btnColor: 'bg-emerald-600 hover:bg-emerald-700',
  },
  // Fuego
  {
    brand: 'Fuego',
    model: 'Black Heels',
    tagline: '3" Latin Heel',
    affiliateUrl: FUEGO_URL,
    imagePlaceholder: 'bg-gray-950',
    textColor: 'text-white',
    accentColor: 'text-rose-400',
    btnColor: 'bg-rose-600 hover:bg-rose-700',
  },
  {
    brand: 'Fuego',
    model: 'Rose Gold Heels',
    tagline: '2.5" Latin Heel',
    affiliateUrl: FUEGO_URL,
    imagePlaceholder: 'bg-rose-100',
    textColor: 'text-gray-800',
    accentColor: 'text-rose-700',
    btnColor: 'bg-rose-600 hover:bg-rose-700',
  },
  {
    brand: 'Fuego',
    model: 'Dance Sneakers',
    tagline: 'Flat — Beginners',
    affiliateUrl: FUEGO_URL,
    imagePlaceholder: 'bg-rose-50',
    textColor: 'text-gray-800',
    accentColor: 'text-rose-700',
    btnColor: 'bg-rose-600 hover:bg-rose-700',
  },
]

const BRAND_INFO = [
  {
    brand: 'Bailaz',
    description: 'Designed for bachata and salsa. Exceptional grip, flexibility and comfort on the dance floor.',
    features: ['Suede soles for smooth turns', 'Flexible cushioned insole', 'Heels & flats available'],
    affiliateUrl: BAILAZ_URL,
  },
  {
    brand: 'Pulse',
    description: 'Trusted by instructors and dancers across Australia. Stylish designs built for hours of social dancing.',
    features: ['Durable construction', 'Wide range of sizes', 'Ankle strap support'],
    affiliateUrl: PULSE_URL,
  },
  {
    brand: 'Fuego',
    description: 'Bold and comfortable dance shoes built for the bachata lifestyle. Great for beginners and advanced dancers alike.',
    features: ['Lightweight design', 'Non-slip suede sole', 'Open-toe & closed-toe options'],
    affiliateUrl: FUEGO_URL,
  },
]


const FAQS = [
  {
    q: 'What shoes are best for bachata?',
    a: 'The best bachata shoes have a suede or leather sole that allows smooth pivots and turns on the dance floor. Heels of 2–3 inches are popular for women, while men typically prefer low-heeled or flat dance shoes with a flexible sole. Brands like Bailaz, Pulse and Fuego are favourites in the Australian bachata community.',
  },
  {
    q: 'Can I wear regular shoes for bachata dancing?',
    a: 'Regular shoes are not ideal for bachata because they usually have rubber soles that grip the floor too much, making turns difficult and risking knee injury. Dance shoes with suede soles allow the right amount of slide for spins and footwork.',
  },
  {
    q: 'Where can I buy bachata shoes in Australia?',
    a: 'You can find new and second-hand bachata shoes in our Bachata Hub marketplace. Use code BACHATAAU at checkout to support the Australian dance community. Brands like Bailaz, Pulse and Fuego are all available.',
  },
  {
    q: 'What heel height is best for bachata?',
    a: 'Most female bachata dancers prefer a 2–3 inch (5–7 cm) heel. This height gives good posture and hip movement without being too uncomfortable for long social nights. Beginners often start with a lower 1.5–2 inch heel for stability.',
  },
  {
    q: 'Are bachata shoes the same as salsa shoes?',
    a: 'Yes — bachata and salsa shoes are generally the same type of Latin dance shoe. The key feature is the suede sole. Some dancers prefer a slightly lower heel or more ankle support for bachata compared to salsa, but both styles use the same footwear.',
  },
]

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'FAQPage',
      mainEntity: FAQS.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
    {
      '@type': 'ItemList',
      name: 'Bachata Dance Shoes Brands in Australia',
      description: 'Top bachata and latin dance shoe brands available in Australia',
      itemListElement: BRAND_INFO.map((brand, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: brand.brand,
        description: brand.description,
        url: brand.affiliateUrl,
      })),
    },
  ],
}

export default async function BachataShoes() {
  const [pulseProducts, bailazProducts, fuegoProducts] = await Promise.all([
    fetchProducts('https://www.pulsedanceshoes.com.au', 3),
    fetchProducts('https://dancesneakersaustralia.com.au', 3),
    fetchProducts('https://fuegodance.com', 3),
  ])

  const liveShoes = [
    ...bailazProducts.map(p => ({
      brand: 'Bailaz',
      model: p.title,
      price: p.variants[0]?.price ? `$${p.variants[0].price}` : null,
      image: p.images[0]?.src ?? null,
      affiliateUrl: BAILAZ_URL,
      accentColor: 'text-amber-700',
      btnColor: 'bg-amber-700 hover:bg-amber-800',
    })),
    ...pulseProducts.map(p => ({
      brand: 'Pulse',
      model: p.title,
      price: p.variants[0]?.price ? `$${p.variants[0].price}` : null,
      image: p.images[0]?.src ?? null,
      affiliateUrl: PULSE_URL,
      accentColor: 'text-emerald-700',
      btnColor: 'bg-emerald-600 hover:bg-emerald-700',
    })),
    ...fuegoProducts.map(p => ({
      brand: 'Fuego',
      model: p.title,
      price: p.variants[0]?.price ? `$${p.variants[0].price}` : null,
      image: p.images[0]?.src ?? null,
      affiliateUrl: FUEGO_URL,
      accentColor: 'text-rose-700',
      btnColor: 'bg-rose-600 hover:bg-rose-700',
    })),
  ]

  // Fall back to static placeholders if all fetches failed
  const displayShoes = liveShoes.length > 0 ? liveShoes : FEATURED_SHOES.map(s => ({
    brand: s.brand,
    model: s.model,
    price: null,
    image: null,
    affiliateUrl: s.affiliateUrl,
    accentColor: s.accentColor,
    btnColor: s.btnColor,
  }))

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <div className="bg-emerald-50 dark:bg-gray-900 py-10 sm:py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-amber-900 dark:text-amber-200 mb-4">
            Bachata Shoes Australia
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Find the perfect dancing shoes for bachata. New and second-hand Latin dance shoes from top brands, right here in Australia.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-full font-semibold text-lg transition-colors shadow-lg"
          >
            Browse Dance Shoes
          </Link>
        </div>
      </div>

      {/* Featured Shoes */}
      <div className="container mx-auto px-4 py-10 sm:py-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-amber-900 dark:text-amber-200 mb-2">
            Shop Popular Bachata Shoes
          </h2>
          <p className="text-gray-600">Click any shoe to shop — our trusted partners ship across Australia</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {displayShoes.map((shoe, i) => (
            <a
              key={`${shoe.brand}-${shoe.model}-${i}`}
              href={shoe.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <div className="relative h-44 bg-gray-100 overflow-hidden">
                {shoe.image ? (
                  <img
                    src={shoe.image}
                    alt={`${shoe.brand} ${shoe.model}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-30">
                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                <span className={`absolute top-2 left-2 text-xs font-bold px-2 py-0.5 rounded-full bg-white/90 ${shoe.accentColor} shadow-sm`}>
                  {shoe.brand}
                </span>
              </div>
              <div className="p-3">
                <h3 className="text-sm font-bold text-gray-900 mb-1 line-clamp-2">{shoe.model}</h3>
                {shoe.price && <p className={`text-sm font-semibold mb-2 ${shoe.accentColor}`}>{shoe.price}</p>}
                <div className={`w-full text-center text-white text-xs font-semibold py-2 rounded-lg transition-colors ${shoe.btnColor}`}>
                  Shop Now →
                </div>
              </div>
            </a>
          ))}
        </div>
        <p className="text-center text-xs text-gray-400 mt-4">Affiliate links — we may earn a small commission at no extra cost to you</p>
      </div>

      <div className="container mx-auto px-4 py-10 sm:py-16 max-w-4xl">

        {/* What to look for */}
        <section className="mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-amber-900 dark:text-amber-200 mb-4">
            What to Look for in Bachata Dancing Shoes
          </h2>
          <p className="text-gray-600 leading-relaxed mb-4">
            The right pair of bachata shoes makes a huge difference on the dance floor. Unlike regular footwear, proper Latin dance shoes are designed to support the specific movements of bachata — close partner work, hip action, footwork and smooth turns.
          </p>
          <div className="grid sm:grid-cols-3 gap-4 mt-6">
            {[
              { title: 'Suede Sole', desc: 'Allows smooth pivots and spins without gripping the floor too hard. Essential for bachata turns and footwork.' },
              { title: 'Flexible Upper', desc: 'Soft leather or satin upper moves with your foot during hip action and bodywork, providing comfort for hours of dancing.' },
              { title: 'Right Heel Height', desc: 'Women typically choose 2–3 inch heels for good posture. Men prefer flat or low-heeled styles for stability and footwork.' },
            ].map(item => (
              <div key={item.title} className="bg-primary/5 rounded-xl p-5 border border-primary/10">
                <h3 className="font-bold text-primary mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Brands */}
        <section className="mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-amber-900 dark:text-amber-200 mb-6">
            Popular Bachata Shoe Brands in Australia
          </h2>
          <div className="flex flex-col gap-5">
            {BRAND_INFO.map(brand => (
              <a
                key={brand.brand}
                href={brand.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow hover:border-primary/30"
              >
                <h3 className="text-xl font-bold text-amber-900 dark:text-amber-200 mb-2">{brand.brand}</h3>
                <p className="text-gray-600 mb-3">{brand.description}</p>
                <ul className="flex flex-wrap gap-2">
                  {brand.features.map(f => (
                    <li key={f} className="text-xs bg-secondary/10 text-secondary font-semibold px-3 py-1 rounded-full">
                      {f}
                    </li>
                  ))}
                </ul>
              </a>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-amber-900 dark:text-amber-200 mb-6">
            Frequently Asked Questions About Bachata Shoes
          </h2>
          <div className="flex flex-col gap-4">
            {FAQS.map(({ q, a }) => (
              <details key={q} className="group border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                <summary className="flex justify-between items-center p-5 cursor-pointer font-semibold text-amber-900 dark:text-amber-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors list-none">
                  <span>{q}</span>
                  <span className="text-primary group-open:rotate-45 transition-transform text-2xl leading-none flex-shrink-0 ml-3">+</span>
                </summary>
                <div className="px-5 pb-5 pt-2 text-gray-600 leading-relaxed border-t border-gray-100">
                  {a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-emerald-600 rounded-2xl p-8 text-center text-white shadow-xl">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">Ready to Find Your Perfect Dance Shoes?</h2>
          <p className="text-white/90 mb-6 text-lg">
            Browse new and second-hand bachata shoes in our marketplace. Use code <strong>BACHATAAU</strong> to support the Australian dance community.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-white text-primary px-8 py-3 rounded-full font-bold text-lg hover:bg-gray-50 transition-colors shadow-md"
          >
            Browse the Marketplace
          </Link>
        </section>
      </div>
    </div>
  )
}
