import type { Metadata } from 'next'
import ShopPageContent from './ShopPageClient'

export const metadata: Metadata = {
  title: 'Bachata Shoes & Dance Gear Marketplace - Buy & Sell',
  description: 'Buy and sell bachata shoes, latin dance shoes and dance gear in Australia. New and second-hand listings from the community. Use code BACHATAAU for a discount.',
  keywords: [
    'bachata shoes', 'dancing shoes australia', 'latin dance shoes australia',
    'dance shoes buy sell', 'second hand dance shoes', 'bachata gear',
    'bailaz shoes australia', 'pulse dance shoes', 'fuego dance shoes',
    'dance marketplace australia', 'bachata accessories',
  ],
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    title: 'Bachata Shoes & Dance Gear Marketplace',
    description: 'Buy and sell bachata shoes and dance gear in Australia. New and second-hand listings from the community.',
    url: 'https://bachata.au/shop',
  },
}

export default function ShopPage() {
  return <ShopPageContent />
}
