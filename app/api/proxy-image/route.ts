import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const ALLOWED_HOSTS = [
  'drive.google.com',
  'lh3.googleusercontent.com',
  'res.cloudinary.com',
  'scontent.cdninstagram.com',
  'scontent-syd2-1.cdninstagram.com',
  'firebasestorage.googleapis.com',
  'storage.googleapis.com',
  'images.unsplash.com',
]

export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl.searchParams.get('url')
    if (!url) {
      return new NextResponse('Missing URL parameter', { status: 400 })
    }

    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return new NextResponse('Invalid URL', { status: 400 })
    }

    if (parsed.protocol !== 'https:') {
      return new NextResponse('Only HTTPS URLs allowed', { status: 400 })
    }

    const allowed = ALLOWED_HOSTS.some(h => parsed.hostname === h || parsed.hostname.endsWith('.' + h))
    if (!allowed) {
      return new NextResponse('URL not allowed', { status: 403 })
    }

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Referer': 'https://www.facebook.com/',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Sec-Fetch-Dest': 'image',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-Site': 'cross-site'
      }
    })

    if (!response.ok) {
      console.error('Failed to fetch image:', response.status, response.statusText)
      return new NextResponse('Failed to fetch image', { status: response.status })
    }

    const contentType = response.headers.get('content-type')
    const buffer = await response.arrayBuffer()

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*'
      }
    })
  } catch (error) {
    console.error('Error proxying image:', error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
} 