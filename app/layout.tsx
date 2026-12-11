import type { Metadata } from "next"
import { Plus_Jakarta_Sans } from 'next/font/google'
import "./globals.css"
import { Toaster } from "sonner"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { AIAssistant } from "@/components/AIAssistant"
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration"
import { Analytics } from '@vercel/analytics/react'
import { ThemeProvider } from "@/components/ThemeProvider"
import Script from 'next/script'

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ['300', '400', '500', '600', '700', '800'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jakarta',
  preload: true,
  fallback: ['system-ui', 'arial'],
})

export const metadata: Metadata = {
  title: {
    default: 'Bachata Hub Australia - Events, Schools, Instructors & DJs',
    template: '%s | Bachata Hub Australia'
  },
  description: 'Discover the best Bachata events, schools, instructors, and DJs across Australia. Find local classes, socials, festivals, and competitions. Your complete guide to Bachata dancing in Australia.',
  keywords: [
    'bachata', 'bachata australia', 'bachata dance', 'bachata dancing',
    'bachata sydney', 'bachata melbourne', 'bachata brisbane', 'bachata perth',
    'bachata adelaide', 'bachata gold coast', 'bachata canberra',
    'bachata classes', 'bachata classes australia', 'bachata social',
    'latin dance australia', 'latin dance classes', 'salsa bachata',
    'dance events australia', 'bachata events', 'bachata instructors',
    'bachata schools', 'bachata djs', 'bachata festivals',
    'bachata shoes', 'dancing shoes australia', 'latin dance shoes',
    'bachata shoes australia', 'dance shoes australia',
  ],
  authors: [{ name: 'Bachata Hub Australia' }],
  creator: 'Bachata Hub Australia',
  publisher: 'Bachata Hub Australia',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://bachata.au'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    url: 'https://bachata.au',
    title: 'Bachata Hub Australia - Events, Schools, Instructors & DJs',
    description: 'Discover the best Bachata events, schools, instructors, and DJs across Australia. Find local classes, socials, festivals, and competitions.',
    siteName: 'Bachata Hub Australia',
    images: [
      {
        url: '/images/BACHATA.AU (13).png',
        width: 1200,
        height: 630,
        alt: 'Bachata Hub Australia - Your complete guide to Bachata dancing',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bachata Hub Australia - Events, Schools, Instructors & DJs',
    description: 'Discover the best Bachata events, schools, instructors, and DJs across Australia.',
    images: ['/images/BACHATA.AU (13).png'],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Bachata Hub',
    startupImage: [
      {
        url: '/icons/homescreenIcon/bachata_icon_384x384.png',
        media: '(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2)'
      },
      {
        url: '/icons/homescreenIcon/bachata_icon_384x384.png',
        media: '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)'
      },
      {
        url: '/icons/homescreenIcon/bachata_icon_512x512.png',
        media: '(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3)'
      }
    ]
  },
  icons: {
    icon: [
      { url: '/icons/homescreenIcon/bachata_icon_192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/homescreenIcon/bachata_icon_512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/homescreenIcon/bachata_icon_152x152.png', sizes: '152x152', type: 'image/png' },
      { url: '/icons/homescreenIcon/bachata_icon_192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icons/homescreenIcon/bachata_icon_192x192.png',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#000000',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={plusJakartaSans.variable} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://www.googleapis.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://drive.google.com" />
        {/* Prefetch critical images */}
        <link rel="preload" href="/images/BACHATA.AU (13).png" as="image" />
        <link rel="preload" href="/images/placeholder.svg" as="image" />
        <link rel="icon" href="/favicon.ico?v=2" sizes="any" />
        <link rel="apple-touch-icon" sizes="152x152" href="/icons/homescreenIcon/bachata_icon_152x152.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icons/homescreenIcon/bachata_icon_192x192.png" />
        <meta name="msapplication-TileImage" content="/favicon.ico?v=2" />
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="google-site-verification" content="your-verification-code" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebSite',
                '@id': 'https://bachata.au/#website',
                url: 'https://bachata.au',
                name: 'Bachata Hub Australia',
                description: 'Discover the best Bachata events, schools, instructors, and DJs across Australia.',
                potentialAction: {
                  '@type': 'SearchAction',
                  target: { '@type': 'EntryPoint', urlTemplate: 'https://bachata.au/events?search={search_term_string}' },
                  'query-input': 'required name=search_term_string',
                },
              },
              {
                '@type': 'Organization',
                '@id': 'https://bachata.au/#organization',
                name: 'Bachata Hub Australia',
                url: 'https://bachata.au',
                logo: { '@type': 'ImageObject', url: 'https://bachata.au/images/BACHATA.AU (13).png' },
                description: 'Australia\'s leading bachata dance community. Find events, classes, instructors, DJs and schools across Sydney, Melbourne, Brisbane, Perth and more.',
                address: { '@type': 'PostalAddress', addressCountry: 'AU' },
                areaServed: { '@type': 'Country', name: 'Australia' },
                knowsAbout: ['Bachata', 'Latin Dance', 'Salsa', 'Kizomba', 'Zouk'],
              },
            ],
          })}}
        />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon.ico?v=2" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon.ico?v=2" />
        <link rel="shortcut icon" href="/favicon.ico?v=2" />

      </head>
      <body className={`${plusJakartaSans.className} antialiased min-h-screen flex flex-col`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <Navbar />
          <main className="flex-grow">
            {children}
          </main>
          <Footer />
          <ServiceWorkerRegistration />
          <Toaster />
          <Analytics />
        </ThemeProvider>
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7385002273038894"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </body>
    </html>
  )
}