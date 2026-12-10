export const PULSE_URL = 'https://www.pulsedanceshoes.com.au/discount/BACHATAAU?redirect=/collections/bachata-dance-sneakers-premium-shoes-for-bachata-dancers&sca_ref=8956627.gPEuv2OI8D&utm_source=standard-affiliate-commission&utm_medium=232543&utm_campaign=lionel-coevoet&utm_term=8956627'
export const BAILAZ_URL = 'https://dancesneakersaustralia.com.au/?dt_id=2387970'
export const FUEGO_URL = 'https://fuegodance.com/?rfsn=8658985.03b004&utm_source=refersion&utm_medium=affiliate&utm_campaign=8658985.03b004'

export interface AffiliateShoe {
  brand: string
  model: string
  price: string | null
  image: string | null
  affiliateUrl: string
  accentColor: string
  btnColor: string
}

interface ShopifyProduct {
  title: string
  images: { src: string }[]
  variants: { price: string }[]
}

export async function fetchAffiliateShoes(limit = 3): Promise<AffiliateShoe[]> {
  const fetchBrand = async (storeUrl: string, limit: number): Promise<ShopifyProduct[]> => {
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

  const [bailaz, pulse, fuego] = await Promise.all([
    fetchBrand('https://dancesneakersaustralia.com.au', limit),
    fetchBrand('https://www.pulsedanceshoes.com.au', limit),
    fetchBrand('https://fuegodance.com', limit),
  ])

  const toShoes = (products: ShopifyProduct[], brand: string, url: string, accent: string, btn: string): AffiliateShoe[] =>
    products.map(p => ({
      brand,
      model: p.title,
      price: p.variants[0]?.price ? `$${p.variants[0].price}` : null,
      image: p.images[0]?.src ?? null,
      affiliateUrl: url,
      accentColor: accent,
      btnColor: btn,
    }))

  return [
    ...toShoes(bailaz, 'Bailaz', BAILAZ_URL, 'text-amber-700', 'bg-amber-700 hover:bg-amber-800'),
    ...toShoes(pulse, 'Pulse', PULSE_URL, 'text-emerald-700', 'bg-emerald-600 hover:bg-emerald-700'),
    ...toShoes(fuego, 'Fuego', FUEGO_URL, 'text-rose-700', 'bg-rose-600 hover:bg-rose-700'),
  ]
}
