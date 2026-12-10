import type { Metadata } from 'next'
import Link from 'next/link'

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

const BRANDS = [
  {
    name: 'Bailaz',
    description: 'Premium Latin dance shoes designed for bachata and salsa. Known for exceptional grip, flexibility and comfort on the dance floor.',
    features: ['Suede soles for smooth turns', 'Flexible cushioned insole', 'Available in heels and flats'],
  },
  {
    name: 'Pulse',
    description: 'Professional dance footwear trusted by instructors and dancers across Australia. Stylish designs that hold up to hours of social dancing.',
    features: ['Durable construction', 'Wide range of sizes', 'Ankle strap support'],
  },
  {
    name: 'Fuego',
    description: 'Bold and comfortable dance shoes built for the bachata lifestyle. Great for beginners and advanced dancers alike.',
    features: ['Lightweight design', 'Non-slip suede sole', 'Open-toe and closed-toe options'],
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
      itemListElement: BRANDS.map((brand, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: brand.name,
        description: brand.description,
        url: 'https://bachata.au/shop',
      })),
    },
  ],
}

export default function BachataShoes() {
  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <div className="bg-gradient-to-br from-primary/10 to-secondary/10 py-10 sm:py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-amber-900 dark:text-amber-200 mb-4">
            Bachata Shoes Australia
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Find the perfect dancing shoes for bachata. New and second-hand Latin dance shoes from top brands, right here in Australia.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-secondary text-white px-8 py-3 rounded-full font-semibold text-lg hover:opacity-90 transition-opacity shadow-lg"
          >
            Browse Dance Shoes
          </Link>
        </div>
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
            {BRANDS.map(brand => (
              <div key={brand.name} className="border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-amber-900 dark:text-amber-200 mb-2">{brand.name}</h3>
                    <p className="text-gray-600 mb-3">{brand.description}</p>
                    <ul className="flex flex-wrap gap-2">
                      {brand.features.map(f => (
                        <li key={f} className="text-xs bg-secondary/10 text-secondary font-semibold px-3 py-1 rounded-full">
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-secondary text-white px-8 py-3 rounded-full font-semibold hover:opacity-90 transition-opacity shadow-md"
            >
              Shop Dance Shoes — Use Code BACHATAAU
            </Link>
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
        <section className="bg-gradient-to-r from-primary to-secondary rounded-2xl p-8 text-center text-white shadow-xl">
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
