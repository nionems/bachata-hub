"use client"

import Link from "next/link"
import dynamicImport from 'next/dynamic'
import { Calendar, Users, Music, School, ShoppingBag, Trophy, MapPin, Clock, Video, Info, Headphones, Film, Building2, Lightbulb, ChevronRight, ChevronLeft, ExternalLink, ZoomIn, Heart, Smartphone, Share2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useEffect, Suspense, useRef } from 'react'
import { School as SchoolType } from '@/types/school'
// Lazy load carousel to reduce initial bundle size
const Slider = dynamicImport(() => import('react-slick'), { ssr: false })
import "slick-carousel/slick/slick.css"
import "slick-carousel/slick/slick-theme.css"
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { CloudinaryImage } from "@/components/cloudinary-image"
import { ImageModal } from "@/components/image-modal"
import { getWeekEvents } from "./actions/calendar-events"
import WeekendEventsHighlight from "@/components/weekend-events-highlight"
import EventCard from "@/components/event-card"
import { getEventImage } from '@/lib/event-images'
import { useStateFilter } from '@/hooks/useStateFilter'
import { LoadingSpinner } from "@/components/loading-spinner"
import { IdeaBoxForm } from '@/components/IdeaBoxForm'
import { StickyEventBar } from '@/components/StickyEventBar'
import { StateSkyline } from '@/components/StateSkyline'
import { CommunityJoinPopup } from '@/components/CommunityJoinPopup'
import { EventSubmissionForm } from '@/components/EventSubmissionForm'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

// Canonical ID for recurring Google Calendar events: strip _YYYYMMDD(THHMMSSZ)? suffix
function canonicalCalId(id: string): string {
  return id.replace(/_\d{8}(T\d{6}Z)?$/, '')
}

// Deterministic seed so each event shows a starting heart count (same as events page)
function seedLikes(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0
  return 4 + (Math.abs(h) % 24) // 4–27
}

// Add this interface at the top of your file
interface Event {
  id: string
  name: string
  date: string
  time: string
  start: string
  end: string
  description: string
  location: string
  state: string
  address: string
  eventLink: string
  price: string
  ticketLink: string
  imageUrl: string
  comment: string
  googleMapLink: string
}

// Add these helper functions
const getUserLocation = async (): Promise<{ city: string; state: string } | null> => {
  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject)
    })

    const { latitude, longitude } = position.coords
    const response = await fetch(
      `https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=YOUR_OPENCAGE_API_KEY`
    )
    const data = await response.json()

    if (data.results && data.results.length > 0) {
      const components = data.results[0].components
      return {
        city: components.city || components.suburb || '',
        state: components.state || ''
      }
    }
    return null
  } catch (error) {
    console.error('Error getting location:', error)
    return null
  }
}

const filterEventsByLocation = (events: Event[], userLocation: { city: string; state: string } | null) => {
  if (!userLocation) return events

  return events.filter(event => {
    const eventLocation = event.location.toLowerCase()
    return eventLocation.includes(userLocation.city.toLowerCase()) ||
           eventLocation.includes(userLocation.state.toLowerCase())
  })
}

function convertGoogleDriveUrl(url: string): string {
  // Check if it's already in the correct format
  if (url.includes('uc?export=view&id=')) {
    return url
  }
  
  // Handle different Google Drive URL formats
  if (url.includes('drive.google.com')) {
    if (url.includes('/file/d/')) {
      // Extract file ID from URL like https://drive.google.com/file/d/FILE_ID/view
      const fileId = url.split('/file/d/')[1].split('/')[0]
      return `https://drive.google.com/uc?export=view&id=${fileId}`
    } else if (url.includes('id=')) {
      // Extract file ID from URL containing id= parameter
      const fileId = url.split('id=')[1].split('&')[0]
      return `https://drive.google.com/uc?export=view&id=${fileId}`
    }
  }
  return url // Return original URL if it's not a Google Drive URL
}

/**
 * Home Page Component
 * This is the main landing page that displays:
 * - Hero section with call-to-action buttons
 * - Feature cards for different sections
 * - Featured events from Google Calendar
 */
interface ShopItem {
  id: string
  name: string
  price: string
  imageUrl: string
  website: string
  instagramUrl: string
  condition: string
  discountCode: string
}

export default function Home() {
  const [schools, setSchools] = useState<SchoolType[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [featuredShoes, setFeaturedShoes] = useState<ShopItem[]>([])
  const router = useRouter()
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<{ url: string; title: string } | null>(null)
  const [isIdeaBoxOpen, setIsIdeaBoxOpen] = useState(false)
  const [isCommunityPopupOpen, setIsCommunityPopupOpen] = useState(false)
  const [isEventSubmissionOpen, setIsEventSubmissionOpen] = useState(false)
  const [showAllEvents, setShowAllEvents] = useState(false)
  const [showIOSInstall, setShowIOSInstall] = useState(false)
  const [likedCalendarEvents, setLikedCalendarEvents] = useState<Set<string>>(new Set())
  const [calendarLikeCounts, setCalendarLikeCounts] = useState<Record<string, number>>({})

  // Show community popup only on first visit (per browser/device) - DISABLED
  // useEffect(() => {
  //   const hasDismissed = localStorage.getItem('communityPopupDismissed');
  //   console.log('Checking popup trigger - hasDismissed:', hasDismissed);
  //   if (!hasDismissed) {
  //     console.log('Setting popup timer - will show in 3 seconds');
  //     const timer = setTimeout(() => {
  //       console.log('Popup timer triggered - setting isCommunityPopupOpen to true');
  //       setIsCommunityPopupOpen(true);
  //     }, 3000);
  //     return () => clearTimeout(timer);
  //   } else {
  //     console.log('Popup already dismissed - not showing');
  //   }
  // }, []);

  // Handler to close the popup and set the dismissed flag
  const handleCommunityPopupClose = () => {
    console.log('Closing popup and setting dismissed flag');
    localStorage.setItem('communityPopupDismissed', 'true');
    setIsCommunityPopupOpen(false);
  };

  const { selectedState, setSelectedState, filteredItems: filteredEvents, isGeoLoading, error: geoError } = useStateFilter(events, { useGeolocation: true })
  
  // Determine which events to show based on toggle
  const displayEvents = showAllEvents ? events : filteredEvents

  // Add debugging for state filtering
  useEffect(() => {
    console.log('State filtering debug:', {
      totalEvents: events.length,
      selectedState,
      filteredEventsCount: filteredEvents.length,
      isGeoLoading,
      geoError
    })
    
    if (selectedState === 'SA') {
      console.log('SA events found:', filteredEvents.filter(e => e.state === 'SA'))
      console.log('All events with their states:', events.map(e => ({ name: e.name, state: e.state, location: e.location })))
    }
  }, [events, selectedState, filteredEvents, isGeoLoading, geoError])

  useEffect(() => {
    // Fetch events immediately without waiting for geolocation (non-blocking)
    const fetchEvents = async () => {
      try {
        setLoading(true)
        
        // Fetch all events first for immediate display
        let weekEvents = await getWeekEvents()
        
        // Then try to get user location in background (non-blocking)
        getUserLocation()
          .then((userLocation) => {
            const detectedState = userLocation?.state
            console.log('Detected state:', detectedState)
            
            // If user is in South Australia, refetch only SA events
            if (detectedState === 'SA' || detectedState === 'South Australia') {
              console.log('User is in South Australia, fetching only SA events')
              getWeekEvents(undefined, 'SA')
                .then((saEvents) => {
                  const formattedEvents = formatEvents(saEvents)
                  setEvents(formattedEvents)
                })
                .catch((err) => {
                  console.error('Error fetching SA events:', err)
                })
            }
          })
          .catch((err) => {
            console.error('Error getting location:', err)
            // Continue with all events if location fails
          })
        
        console.log('Fetched events:', weekEvents)
        const formattedEvents = formatEvents(weekEvents)
        console.log('Formatted events:', formattedEvents)
        setEvents(formattedEvents)
        setLoading(false)
      } catch (err) {
        console.error('Error fetching events:', err)
        setError('Failed to load events')
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  // Fetch featured shoes for homepage strip
  useEffect(() => {
    fetch('/api/shops')
      .then(r => r.ok ? r.json() : [])
      .then((shops: ShopItem[]) => {
        const BRAND_ORDER = ['bailaz', 'pulse', 'fuego']
        const priority = (s: ShopItem) => {
          const idx = BRAND_ORDER.findIndex(b => s.name.toLowerCase().includes(b))
          return idx === -1 ? BRAND_ORDER.length : idx
        }
        const withImage = shops
          .filter(s => s.condition === 'New' && s.imageUrl)
          .sort((a, b) => priority(a) - priority(b))
        setFeaturedShoes(withImage.slice(0, 8))
      })
      .catch(() => {})
  }, [])

  // Load calendar likes — backend is source of truth, localStorage is cache
  useEffect(() => {
    const getOrCreateUserId = (): string => {
      try {
        let id = localStorage.getItem('bachataUserId')
        if (!id) {
          id = crypto.randomUUID()
          localStorage.setItem('bachataUserId', id)
        }
        return id
      } catch {
        return crypto.randomUUID()
      }
    }

    const userId = getOrCreateUserId()

    // Seed from localStorage immediately so UI isn't empty while fetching
    try {
      const stored = localStorage.getItem('likedCalendarEvents')
      if (stored) setLikedCalendarEvents(new Set(JSON.parse(stored)))
    } catch {}

    // Fetch authoritative state from backend (counts are keyed by canonical ID)
    fetch(`/api/calendar/likes?userId=${encodeURIComponent(userId)}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return
        setCalendarLikeCounts(data.counts ?? {})
        const liked = new Set<string>(data.likedByUser ?? [])
        setLikedCalendarEvents(liked)
        try { localStorage.setItem('likedCalendarEvents', JSON.stringify([...liked])) } catch {}
      })
      .catch(() => {})
  }, [])

  const toggleCalendarLike = async (e: React.MouseEvent, eventId: string, eventName: string) => {
    e.stopPropagation()
    const cid = canonicalCalId(eventId)
    const isLiked = likedCalendarEvents.has(cid)
    const action = isLiked ? 'unlike' : 'like'
    const seed = seedLikes(eventName)

    const newLiked = new Set(likedCalendarEvents)
    if (isLiked) newLiked.delete(cid)
    else newLiked.add(cid)
    setLikedCalendarEvents(newLiked)
    setCalendarLikeCounts(prev => ({
      ...prev,
      [cid]: Math.max(seed, (prev[cid] ?? seed) + (isLiked ? -1 : 1)),
    }))

    try { localStorage.setItem('likedCalendarEvents', JSON.stringify([...newLiked])) } catch {}
    try {
      const userId = localStorage.getItem('bachataUserId') ?? ''
      await fetch('/api/calendar/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: cid, action, userId }),
      })
    } catch {}
  }

  const formatEventDateTime = (event: any) => {
    if (!event) return { date: "No upcoming events", time: "" }

    const start = event.start.dateTime ? new Date(event.start.dateTime) : new Date(event.start.date)

    if (!event.start.dateTime) {
      return {
        date: start.toLocaleDateString("en-AU", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
        time: "All day",
      }
    }

    return {
      date: start.toLocaleDateString("en-AU", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      time: start.toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" }),
    }
  }

  const formatEvents = (weekEvents: any[]) => {
    console.log('Raw events:', weekEvents)
    
    // Filter out past events - only show events from today onwards (date only, not time)
    const today = new Date()
    today.setHours(0, 0, 0, 0) // Set to start of today
    
    const futureEvents = weekEvents.filter(event => {
      const eventStart = event.start?.dateTime || event.start?.date
      if (!eventStart) return false
      
      const eventDate = new Date(eventStart)
      eventDate.setHours(0, 0, 0, 0) // Set to start of event date for comparison
      
      // Show events from today onwards (including today)
      return eventDate >= today
    })
    
    console.log('Future events after filtering:', futureEvents)
    
    const formattedWeekEvents = futureEvents.map(event => {
      // Get the image URL from the event
      let imageUrl = event.image || ''
      console.log('Original image URL:', imageUrl)

      // Check description for Google Drive URL if no image URL exists
      if (!imageUrl && event.description) {
        // Look for Google Drive URLs
        const driveMatch = event.description.match(/https:\/\/drive\.google\.com\/[^\s"']+/)
        if (driveMatch) {
          const driveUrl = driveMatch[0].trim()
          // Convert Google Drive URL to direct image URL
          const fileId = driveUrl.match(/\/d\/([^\/]+)/)?.[1] || driveUrl.match(/id=([^&]+)/)?.[1]
          if (fileId) {
            // Use the correct Google Drive image URL format
            imageUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`
            console.log('Found and converted Google Drive URL:', imageUrl)
          }
        }
      }

      // Clean the image URL if it exists
      if (imageUrl) {
        // Remove any HTML tags
        imageUrl = imageUrl.replace(/<[^>]*>/g, '')
        // Remove any URL-encoded characters
        imageUrl = imageUrl.replace(/%3E/g, '')
        // Remove any quotes
        imageUrl = imageUrl.replace(/["']/g, '')
        // Trim whitespace
        imageUrl = imageUrl.trim()
        // Take only the first part if there are multiple URLs
        imageUrl = imageUrl.split(' ')[0]
        console.log('Cleaned image URL:', imageUrl)
      }

      // Format all events to have the same structure
      const formattedEvent = {
        id: event.id || event.iCalUID,
        name: event.summary || 'Untitled Event',
        date: event.start.dateTime ? new Date(event.start.dateTime).toLocaleDateString('en-AU', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }) : event.start.date,
        time: event.start.dateTime ? new Date(event.start.dateTime).toLocaleTimeString('en-AU', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }) : 'All day',
        start: event.start.dateTime || event.start.date,
        end: event.end.dateTime || event.end.date,
        description: event.description?.replace(/\[image:.*?\]/, '').trim() || "No description available",
        location: event.location || "Location TBA",
        state: (() => {
          const location = event.location || '';
          // Try to extract state from location with more comprehensive patterns
          const stateMatch = location.match(/\b(NSW|VIC|QLD|WA|SA|TAS|ACT|NT|New South Wales|Victoria|Queensland|Western Australia|South Australia|Tasmania|Australian Capital Territory|Northern Territory)\b/i);
          if (stateMatch) {
            const state = stateMatch[0].toUpperCase();
            // Map full state names to abbreviations
            const stateMap: { [key: string]: string } = {
              'NEW SOUTH WALES': 'NSW',
              'VICTORIA': 'VIC',
              'QUEENSLAND': 'QLD',
              'WESTERN AUSTRALIA': 'WA',
              'SOUTH AUSTRALIA': 'SA',
              'TASMANIA': 'TAS',
              'AUSTRALIAN CAPITAL TERRITORY': 'ACT',
              'NORTHERN TERRITORY': 'NT'
            };
            return stateMap[state] || state;
          }
          
          // Additional check for South Australia by city names
          const saCities = ['adelaide', 'mount gambier', 'whyalla', 'murray bridge', 'port augusta'];
          const locationLower = location.toLowerCase();
          if (saCities.some(city => locationLower.includes(city))) {
            return 'SA';
          }
          
          return "TBA";
        })(),
        address: event.location || "TBA",
        eventLink: event.htmlLink || "",
        price: "TBA",
        ticketLink: "",
        imageUrl: imageUrl || '/images/placeholder.svg',
        comment: event.description?.replace(/\[image:.*?\]/, '').trim() || "No description available",
        googleMapLink: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location || '')}`
      }
      console.log('Formatted event:', formattedEvent)
      return formattedEvent
    })

    console.log('All formatted events:', formattedWeekEvents)
    return formattedWeekEvents
  }

  // Add this carousel settings object before your Home component
  // Only create settings when Slider is loaded and events are available
  const settings = displayEvents.length > 0 ? {
    dots: false,
    infinite: displayEvents.length > 3,
    speed: 500,
    slidesToShow: Math.min(3, displayEvents.length),
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    swipeToSlide: true,
    touchThreshold: 10,
    nextArrow: <CustomNextArrow />,
    prevArrow: <CustomPrevArrow />,
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: Math.min(2, displayEvents.length),
          slidesToScroll: 1,
        }
      },
      {
        breakpoint: 640,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1
        }
      }
    ]
  } : null

  // Custom arrow components
  function CustomNextArrow(props: any) {
    const { onClick } = props;
    return (
      <div
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 cursor-pointer bg-white/80 hover:bg-white rounded-full p-2 shadow-lg"
        onClick={onClick}
      >
        <ChevronRight className="h-6 w-6 text-primary" />
      </div>
    );
  }

  function CustomPrevArrow(props: any) {
    const { onClick } = props;
    return (
      <div
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 cursor-pointer bg-white/80 hover:bg-white rounded-full p-2 shadow-lg"
        onClick={onClick}
      >
        <ChevronLeft className="h-6 w-6 text-primary" />
      </div>
    );
  }

  // Add this function to get the best event link (excluding Google Drive links)
  const getEventLink = (event: Event) => {
    // First check if there are any links in the description
    if (event.description) {
      // Look for various event platform links in the description
      const linkPatterns = [
        /https:\/\/[^\s"']*(facebook\.com|fb\.com)[^\s"']*/i,
        /https:\/\/[^\s"']*(trybooking\.com|humanitix\.com|eventbrite\.com|ticketek\.com|ticketmaster\.com)[^\s"']*/i,
        /https:\/\/[^\s"']*(instagram\.com|ig\.com)[^\s"']*/i,
        /https:\/\/[^\s"']*(meetup\.com)[^\s"']*/i,
        /https:\/\/[^\s"']*(eventbrite\.com)[^\s"']*/i
      ]
      
      for (const pattern of linkPatterns) {
        const match = event.description.match(pattern)
        if (match && !match[0].includes('drive.google.com')) {
          return match[0].trim()
        }
      }
    }
    
    // Fallback to ticketLink or eventLink if no description links found
    if (event.ticketLink && !event.ticketLink.includes('drive.google.com')) {
      return event.ticketLink
    }
    if (event.eventLink && !event.eventLink.includes('drive.google.com') && !event.eventLink.includes('calendar.google.com')) {
      return event.eventLink
    }
    return null
  }

  // Add this function to handle event link clicks
  const handleEventLinkClick = (event: Event, e: React.MouseEvent) => {
    e.stopPropagation()
    const link = getEventLink(event)
    if (link) {
      window.open(link, '_blank')
    }
  }

  // Add this function to handle event clicks
  const handleEventClick = (event: Event) => {
    const link = getEventLink(event) || event.eventLink
    if (link) window.open(link, '_blank')
  }

  // Add this function to handle image clicks
  const handleImageClick = (event: Event, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedImage({
      url: event.imageUrl,
      title: event.name
    })
    setIsImageModalOpen(true)
  }

  // Don't block the whole page on events loading — handle it inline in the events section

  try {
    return (
      <main className="min-h-screen">
        
        {/* Hero Section — hidden on mobile, desktop only */}
        <section className="relative overflow-hidden hidden sm:block">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary"></div>
          {/* Animated depth orbs — hidden on mobile to save space */}
          <div className="hidden sm:block absolute top-[-15%] left-[10%] w-72 h-72 bg-white/10 rounded-full blur-3xl animate-pulse pointer-events-none" style={{animationDuration:'4s'}} />
          <div className="hidden sm:block absolute bottom-[-15%] right-[10%] w-80 h-80 bg-violet-400/20 rounded-full blur-3xl animate-pulse pointer-events-none" style={{animationDuration:'5s',animationDelay:'1.5s'}} />

          {/* Desktop-only hero with logo */}
          <div className="hidden sm:block relative z-10">
            <div className="container mx-auto px-0 h-[38vh] flex flex-col items-center justify-center">
              <div className="w-full flex flex-col items-center justify-center">
                <p className="text-base md:text-lg lg:text-xl text-white/90 text-center comic-neue px-4 mt-4 md:mt-6">
                  Your Bachata Guide in Australia & more...
                </p>
                <div className="flex items-center justify-center gap-2 md:gap-4 relative w-full px-4 md:px-8">
                  <Link href="/events" className="w-28 md:w-36 ml-12 md:ml-24">
                    <Button size="sm" className="w-full bg-white text-primary hover:bg-gray-100 text-sm whitespace-nowrap font-semibold shadow-md animate-wiggle">
                      Explore Events
                    </Button>
                  </Link>
                  <Image
                    src="/images/BACHATA.AU (13).png"
                    alt="Bachata Australia Logo"
                    width={400}
                    height={400}
                    quality={90}
                    priority
                    fetchPriority="high"
                    className="w-48 h-48 md:w-80 md:h-80 relative z-10 -mt-4 md:-mt-6"
                    style={{ objectFit: 'contain', mixBlendMode: 'multiply', maxWidth: '100%', height: 'auto' }}
                  />
                  <Link href="/community" className="w-28 md:w-36 mr-12 md:mr-24">
                    <Button size="sm" className="w-full bg-gradient-to-r from-emerald-500 to-violet-500 hover:from-emerald-600 hover:to-violet-600 text-white text-sm whitespace-nowrap shadow-lg hover:shadow-xl transition-all duration-200">
                      Join Community
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

        </section>

        {/* Sticky Event Bar — visible on all screen sizes */}
        <StickyEventBar />

        {/* Featured Shoes — shown on mobile above events */}
        {featuredShoes.length > 0 && (
          <section className="bg-white pt-2 pb-0">
            <div className="px-4 flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Dance Shoes
              </h2>
              <Link href="/shop" className="text-xs text-primary font-medium flex items-center gap-1">
                See all <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto px-4 pb-3 scrollbar-hide" style={{scrollSnapType:'x mandatory'}}>
              {featuredShoes.map(shoe => (
                <div
                  key={shoe.id}
                  className="flex-shrink-0 w-40"
                  style={{scrollSnapAlign:'start'}}
                >
                  <div className="relative w-40 h-40 rounded-xl overflow-hidden bg-gray-100 mb-1.5">
                    <Image
                      src={shoe.imageUrl}
                      alt={shoe.name}
                      fill
                      className="object-cover"
                      sizes="160px"
                      onError={(e) => { (e.target as HTMLImageElement).src = '/images/placeholder.svg' }}
                    />
                  </div>
                  <p className="text-xs font-semibold text-gray-900 truncate">{shoe.name}</p>
                  {shoe.price && <p className="text-xs text-primary font-bold mb-1">{shoe.price}</p>}
                  {shoe.discountCode && (
                    <p className="text-xs bg-yellow-100 text-yellow-800 font-mono px-1.5 py-0.5 rounded mb-1 truncate">
                      {shoe.discountCode}
                    </p>
                  )}
                  <button
                    className="w-full text-xs font-semibold text-white bg-gradient-to-r from-emerald-500 to-violet-500 rounded-lg py-1.5 hover:from-emerald-600 hover:to-violet-600 transition-all"
                    onClick={() => {
                      const link = shoe.website || shoe.instagramUrl
                      if (link) window.open(link, '_blank')
                    }}
                  >
                    Get Deal
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Events This Week - Carousel */}
        <section className="py-2 sm:py-8 bg-white">
          <div className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row items-center justify-between mb-2 sm:mb-4 gap-1">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-center bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Featured Events This Week
                {!showAllEvents && selectedState !== 'all' && ` in ${selectedState}`}
                {showAllEvents && ' - All Events'}
              </h2>
              <div className="hidden sm:block">
                <Button
                  onClick={() => setShowAllEvents(!showAllEvents)}
                  variant="outline"
                  size="sm"
                  className="text-xs sm:text-sm"
                >
                  {showAllEvents ? `Show ${selectedState !== 'all' ? selectedState : 'Local'} Events` : 'Show All Events'}
                </Button>
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center items-center py-8">
                <div className="text-center">
                  <LoadingSpinner size="lg" />
                  <p className="mt-4 text-gray-600">Loading events from across Australia...</p>
                </div>
              </div>
            ) : displayEvents.length > 0 ? (
              <div className="relative">
                {settings && <Slider {...settings}>
                  {displayEvents.map((event) => (
                    <div key={event.id} className="px-1 md:px-2">
                      <div 
                        className="bg-gradient-to-r from-emerald-400 to-violet-500 p-1 rounded-lg shadow-lg overflow-hidden relative h-72"
                      >
                        <div className="relative w-full h-full bg-white">
                          {event.imageUrl && event.imageUrl !== '/images/placeholder.svg' ? (
                            <div
                              className="relative w-full h-full bg-gradient-to-r from-emerald-400 to-violet-500 overflow-hidden flex items-start justify-center cursor-pointer"
                              onClick={() => handleEventClick(event)}
                            >
                              <div className="relative w-full h-full">
                                <Image
                                  src={event.imageUrl}
                                  alt={event.name}
                                  fill
                                  loading="lazy"
                                  fetchPriority="low"
                                  className="object-cover"
                                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                  placeholder="blur"
                                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                                  onError={(e) => {
                                    console.error('Error loading image:', event.imageUrl)
                                    const target = e.target as HTMLImageElement
                                    target.src = '/images/placeholder.svg'
                                  }}
                                />
                                {/* Date and time overlay on top of image */}
                                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-medium">
                                  {(() => {
                                    try {
                                      const eventDate = new Date(event.date);
                                      const dayName = eventDate.toLocaleDateString('en-AU', { weekday: 'short' });
                                      const formattedDate = eventDate.toLocaleDateString('en-AU', { 
                                        day: 'numeric', 
                                        month: 'short' 
                                      });
                                      const formattedTime = event.time && event.time !== 'All day' ? event.time : '';
                                      return `${dayName} ${formattedDate}${formattedTime ? ` • ${formattedTime}` : ''}`;
                                    } catch {
                                      return 'TBD';
                                    }
                                  })()}
                                </div>
                                {/* Location overlay */}
                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-8 px-3 py-2 text-white">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="font-semibold text-xs mb-1">{event.name}</div>
                                      <div className="text-xs opacity-90">{event.location}</div>
                                    </div>
                                    <button
                                      className="flex items-center gap-1 flex-shrink-0 px-2 py-1 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
                                      onClick={(e) => toggleCalendarLike(e, event.id, event.name)}
                                      title="Like this event"
                                    >
                                      <Heart className={`h-5 w-5 transition-colors drop-shadow ${likedCalendarEvents.has(canonicalCalId(event.id)) ? 'fill-red-500 text-red-500' : 'text-white'}`} />
                                      <span className={`text-xs font-bold ${likedCalendarEvents.has(canonicalCalId(event.id)) ? 'text-red-400' : 'text-white'}`}>
                                        {calendarLikeCounts[canonicalCalId(event.id)] ?? seedLikes(event.name)}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                                {/* Event Link Button */}
                                {getEventLink(event) && (
                                  <div className="absolute top-2 right-2">
                                    <Button
                                      size="sm"
                                      className="bg-gradient-to-r from-emerald-400 to-violet-500 hover:from-emerald-500 hover:to-violet-600 text-white text-xs h-8 px-3 flex items-center gap-1.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 font-semibold border-0"
                                      onClick={(e) => handleEventLinkClick(event, e)}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>Event</span>
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-full bg-gradient-to-r from-emerald-400 to-violet-500 flex items-center justify-center cursor-pointer" onClick={() => handleEventClick(event)}>
                              <div className="text-center text-white p-4">
                                <div className="text-2xl font-bold mb-2">{event.name}</div>
                                <div className="text-sm opacity-90 mb-2">{event.location}</div>
                                <div className="text-xs opacity-80">
                                  {(() => {
                                    try {
                                      const eventDate = new Date(event.date);
                                      const dayName = eventDate.toLocaleDateString('en-AU', { weekday: 'short' });
                                      const formattedDate = eventDate.toLocaleDateString('en-AU', {
                                        day: 'numeric',
                                        month: 'short'
                                      });
                                      const formattedTime = event.time && event.time !== 'All day' ? event.time : '';
                                      return `${dayName} ${formattedDate}${formattedTime ? ` • ${formattedTime}` : ''}`;
                                    } catch {
                                      return 'TBD';
                                    }
                                  })()}
                                </div>
                                {/* Date and time overlay on top of image */}
                                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-medium">
                                  {(() => {
                                    try {
                                      const eventDate = new Date(event.date);
                                      const dayName = eventDate.toLocaleDateString('en-AU', { weekday: 'short' });
                                      const formattedDate = eventDate.toLocaleDateString('en-AU', {
                                        day: 'numeric',
                                        month: 'short'
                                      });
                                      const formattedTime = event.time && event.time !== 'All day' ? event.time : '';
                                      return `${dayName} ${formattedDate}${formattedTime ? ` • ${formattedTime}` : ''}`;
                                    } catch {
                                      return 'TBD';
                                    }
                                  })()}
                                </div>
                                {/* Location overlay */}
                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-8 px-3 py-2 text-white">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="font-semibold text-xs mb-1">{event.name}</div>
                                      <div className="text-xs opacity-90">{event.location}</div>
                                    </div>
                                    <button
                                      className="flex items-center gap-1 flex-shrink-0 px-2 py-1 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
                                      onClick={(e) => toggleCalendarLike(e, event.id, event.name)}
                                      title="Like this event"
                                    >
                                      <Heart className={`h-5 w-5 transition-colors drop-shadow ${likedCalendarEvents.has(canonicalCalId(event.id)) ? 'fill-red-500 text-red-500' : 'text-white'}`} />
                                      <span className={`text-xs font-bold ${likedCalendarEvents.has(canonicalCalId(event.id)) ? 'text-red-400' : 'text-white'}`}>
                                        {calendarLikeCounts[canonicalCalId(event.id)] ?? seedLikes(event.name)}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                                {/* Event Link Button */}
                                {getEventLink(event) && (
                                  <div className="absolute top-2 right-2">
                                    <Button
                                      size="sm"
                                      className="bg-gradient-to-r from-emerald-400 to-violet-500 hover:from-emerald-500 hover:to-violet-600 text-white text-xs h-8 px-3 flex items-center gap-1.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 font-semibold border-0"
                                      onClick={(e) => handleEventLinkClick(event, e)}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      <span>Event</span>
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </Slider>}
              </div>
            ) : !showAllEvents && selectedState === 'SA' && events.length > 0 ? (
              // Fallback: If user is in SA but no SA events found, show all events
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">No events found in South Australia this week.</p>
                <p className="text-sm text-gray-500">Showing events from across Australia instead.</p>
                <div className="relative mt-4">
                  {settings && <Slider {...settings}>
                    {events.slice(0, 6).map((event) => (
                      <div key={event.id} className="px-1 md:px-2">
                        <div 
                          className="bg-gradient-to-r from-emerald-400 to-violet-500 p-1 rounded-lg shadow-lg overflow-hidden relative h-72"
                        >
                          <div className="relative w-full h-full bg-white">
                            {event.imageUrl && event.imageUrl !== '/images/placeholder.svg' ? (
                              <div
                                className="relative w-full h-full bg-gradient-to-r from-emerald-400 to-violet-500 overflow-hidden flex items-start justify-center cursor-pointer"
                                onClick={() => handleEventClick(event)}
                              >
                                <div className="relative w-full h-full">
                                  <Image
                                    src={event.imageUrl}
                                    alt={event.name}
                                    fill
                                    loading="lazy"
                                    className="object-cover"
                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                    onError={(e) => {
                                      console.error('Error loading image:', event.imageUrl)
                                      const target = e.target as HTMLImageElement
                                      target.src = '/images/placeholder.svg'
                                    }}
                                  />
                                  {/* Date and time overlay on top of image */}
                                  <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-medium">
                                    {(() => {
                                      try {
                                        const eventDate = new Date(event.date);
                                        const dayName = eventDate.toLocaleDateString('en-AU', { weekday: 'short' });
                                        const formattedDate = eventDate.toLocaleDateString('en-AU', { 
                                          day: 'numeric', 
                                          month: 'short' 
                                        });
                                        const formattedTime = event.time && event.time !== 'All day' ? event.time : '';
                                        return `${dayName} ${formattedDate}${formattedTime ? ` • ${formattedTime}` : ''}`;
                                      } catch {
                                        return 'TBD';
                                      }
                                    })()}
                                  </div>
                                  {/* Location overlay */}
                                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-8 px-3 py-2 text-white">
                                    <div className="font-semibold text-xs mb-1">{event.name}</div>
                                    <div className="text-xs opacity-90">{event.location}</div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="w-full h-full bg-gradient-to-r from-emerald-400 to-violet-500 flex items-center justify-center cursor-pointer" onClick={() => handleEventClick(event)}>
                                <div className="text-center text-white p-4">
                                  <div className="text-2xl font-bold mb-2">{event.name}</div>
                                  <div className="text-sm opacity-90 mb-2">{event.location}</div>
                                  <div className="text-xs opacity-80">
                                    {(() => {
                                      try {
                                        const eventDate = new Date(event.date);
                                        const dayName = eventDate.toLocaleDateString('en-AU', { weekday: 'short' });
                                        const formattedDate = eventDate.toLocaleDateString('en-AU', { 
                                          day: 'numeric', 
                                          month: 'short' 
                                        });
                                        const formattedTime = event.time && event.time !== 'All day' ? event.time : '';
                                        return `${dayName} ${formattedDate}${formattedTime ? ` • ${formattedTime}` : ''}`;
                                      } catch {
                                        return 'TBD';
                                      }
                                    })()}
                                  </div>
                                </div>
                              </div>
                            )}
                            {/* Event Link Button */}
                            {getEventLink(event) && (
                              <div className="absolute top-3 right-3">
                                <Button
                                  size="sm"
                                  className="bg-gradient-to-r from-emerald-400 to-violet-500 hover:from-emerald-500 hover:to-violet-600 text-white text-xs h-8 px-3 flex items-center gap-1.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 font-semibold border-0"
                                  onClick={(e) => handleEventLinkClick(event, e)}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Event</span>
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </Slider>}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">No events found this week.</p>
              </div>
            )}
            
            {/* Add Your Event and Ticketlime Buttons — desktop only */}
            <div className="hidden sm:block text-center mt-3 sm:mt-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                <Button
                  onClick={() => setIsEventSubmissionOpen(true)}
                  className="bg-gradient-to-r from-emerald-500 to-violet-500 hover:from-emerald-600 hover:to-violet-600 text-white px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 font-semibold text-sm sm:text-base"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Add Your Event
                </Button>
                <Button
                  onClick={() => window.open('https://app.ticketlime.com/auth/register?ref=BACHATAAU', '_blank')}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 font-semibold text-sm sm:text-base"
                >
                  <Image
                    src="/images/ticketlime.JPG"
                    alt="Ticketlime"
                    width={120}
                    height={40}
                    className="h-8 w-auto object-contain rounded-full"
                    unoptimized // Small logo doesn't need optimization
                  />
                </Button>
              </div>
              <p className="text-gray-600 text-xs sm:text-sm mt-2">
                Have an event to share? Submit it here and we'll add it to our calendar!
              </p>
            </div>
          </div>
        </section>

        {/* Features Section - Grid of feature cards */}
        <section className="py-3 sm:py-12">
          <div className="container mx-auto px-4">
            <h2 className="text-base sm:text-2xl font-bold text-center mb-3 sm:mb-8 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Explore Bachata Hub
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              <FeatureCard
                icon={<Calendar className="h-6 w-6 sm:h-7 sm:w-7 text-green-600" />}
                title="Events"
                description="Find Bachata events"
                link="/events"
                accent="green"
              />
              <FeatureCard
                icon={<MapPin className="h-6 w-6 sm:h-7 sm:w-7 text-purple-500" />}
                title="Festivals"
                description="Find Bachata festivals"
                link="/festivals"
                accent="purple"
              />
              <FeatureCard
                icon={<Music className="h-6 w-6 sm:h-7 sm:w-7 text-emerald-500" />}
                title="Top 20"
                description="Most popular Bachata songs"
                link="/music"
                accent="emerald"
              />
              <FeatureCard
                icon={<Users className="h-6 w-6 sm:h-7 sm:w-7 text-green-600" />}
                title="Instructors"
                description="Connect with instructors"
                link="/instructors"
                accent="green"
              />
              <FeatureCard
                icon={<ShoppingBag className="h-6 w-6 sm:h-7 sm:w-7 text-yellow-500" />}
                title="Marketplace"
                description="Find dance shoes, clothing…"
                link="/shop"
                accent="yellow"
              />
              <FeatureCard
                icon={<School className="h-6 w-6 sm:h-7 sm:w-7 text-yellow-500" />}
                title="Schools"
                description="Find your school"
                link="/schools"
                accent="yellow"
              />
              <FeatureCard
                icon={<Headphones className="h-6 w-6 sm:h-7 sm:w-7 text-red-500" />}
                title="DJs"
                description="Find Bachata DJs"
                link="/djs"
                accent="red"
              />
              <FeatureCard
                icon={<Calendar className="h-6 w-6 sm:h-7 sm:w-7 text-yellow-600" />}
                title="Calendar"
                description="Find all events"
                link="/calendar"
                accent="yellow"
              />
              <FeatureCard
                icon={<Trophy className="h-6 w-6 sm:h-7 sm:w-7 text-blue-500" />}
                title="Competitions"
                description="Show off your skills"
                link="/competitions"
                accent="blue"
              />
              <FeatureCard
                icon={<Building2 className="h-6 w-6 sm:h-7 sm:w-7 text-indigo-500" />}
                title="Accoms"
                description="Find places to stay"
                link="/accommodations"
                accent="indigo"
              />
              <FeatureCard
                icon={<Info className="h-6 w-6 sm:h-7 sm:w-7 text-blue-500" />}
                title="About"
                description="Learn more about us"
                link="/about"
                accent="blue"
              />
              <FeatureCard
                icon={<Lightbulb className="h-6 w-6 sm:h-7 sm:w-7 text-yellow-500" />}
                title="Idea Box"
                description="Share your ideas"
                onClick={() => setIsIdeaBoxOpen(true)}
                isButton
                accent="yellow"
              />
              <FeatureCard
                icon={<Smartphone className="h-6 w-6 sm:h-7 sm:w-7 text-sky-500" />}
                title="Get the App"
                description="Add to your home screen"
                onClick={() => setShowIOSInstall(true)}
                isButton
                accent="sky"
              />
              <FeatureCard
                icon={<Film className="h-6 w-6 sm:h-7 sm:w-7 text-purple-500" />}
                title="Videographer"
                description="Watch Bachata videos"
                link="/media"
                accent="purple"
              />
            </div>
          </div>
        </section>

        {/* Add the IdeaBoxForm component */}
        <IdeaBoxForm
          isOpen={isIdeaBoxOpen}
          onClose={() => setIsIdeaBoxOpen(false)}
        />

        {/* iOS / Android install instructions modal */}
        {showIOSInstall && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowIOSInstall(false)}>
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 dark:text-gray-100 text-lg">Add to Home Screen</h3>
                <button onClick={() => setShowIOSInstall(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Use Bachata Hub like a native app — no App Store needed.</p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-sky-500 text-white rounded-full flex items-center justify-center text-xs font-bold">1</span>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Tap the <Share2 className="h-4 w-4 inline text-blue-500 mx-0.5" /> <strong>Share</strong> button at the bottom of your browser
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-sky-500 text-white rounded-full flex items-center justify-center text-xs font-bold">2</span>
                  <p className="text-sm text-gray-700 dark:text-gray-300">Scroll down and tap <strong>"Add to Home Screen"</strong></p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-sky-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</span>
                  <p className="text-sm text-gray-700 dark:text-gray-300">Tap <strong>"Add"</strong> — done! Open it from your home screen anytime.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add the ImageModal component */}
        <ImageModal
          isOpen={isImageModalOpen}
          onClose={() => setIsImageModalOpen(false)}
          imageUrl={selectedImage?.url || ''}
          title={selectedImage?.title || ''}
        />

        {/* Add the CommunityJoinPopup component */}
        <CommunityJoinPopup
          isOpen={isCommunityPopupOpen}
          onClose={handleCommunityPopupClose}
        />

        {/* Add the EventSubmissionForm component */}
        <EventSubmissionForm
          isOpen={isEventSubmissionOpen}
          onClose={() => setIsEventSubmissionOpen(false)}
        />
      </main>
    )
  } catch (error) {
    // Error handling - Display error message if something goes wrong
    console.error("Error in Home component:", error)
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h1>
          <p className="text-gray-600">Please try again later</p>
        </div>
      </div>
    )
  }
}

const accentBubble: Record<string, string> = {
  green:   "bg-green-100 dark:bg-green-900/30",
  purple:  "bg-purple-100 dark:bg-purple-900/30",
  emerald: "bg-emerald-100 dark:bg-emerald-900/30",
  yellow:  "bg-yellow-100 dark:bg-yellow-900/30",
  red:     "bg-red-100 dark:bg-red-900/30",
  blue:    "bg-blue-100 dark:bg-blue-900/30",
  indigo:  "bg-indigo-100 dark:bg-indigo-900/30",
  sky:     "bg-sky-100 dark:bg-sky-900/30",
}

function FeatureCard({ icon, title, description, link, onClick, isButton, accent = "emerald" }: { icon: React.ReactNode; title: string; description: string; link?: string; onClick?: () => void; isButton?: boolean; accent?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } }, { threshold: 0.05 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const bubbleCls = accentBubble[accent] ?? accentBubble.emerald
  const inner = (
    <div className={`group relative h-full hover:-translate-y-1 transition-transform duration-200 ${visible ? 'fade-in-up' : 'opacity-0'}`}>
      {/* Gradient border — appears on hover */}
      <div className="absolute -inset-[1px] bg-gradient-to-br from-emerald-400 to-violet-500 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-3 sm:p-5 rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-200 cursor-pointer text-center h-full premium-card">
        <div className="mb-2 sm:mb-3 flex justify-center">
          <div className={`${bubbleCls} rounded-xl p-2 sm:p-3 transition-transform duration-200 group-hover:scale-110`}>
            {icon}
          </div>
        </div>
        <h3 className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        <p className="text-gray-500 dark:text-gray-400 hidden sm:block text-xs mt-0.5">{description}</p>
      </div>
    </div>
  )
  if (isButton) {
    return (
      <div ref={ref} className="w-full h-full">
        <button type="button" onClick={onClick} className="w-full h-full block">
          {inner}
        </button>
      </div>
    )
  }
  return (
    <div ref={ref} className="w-full h-full">
      <Link href={link || '#'} className="w-full h-full block">
        {inner}
      </Link>
    </div>
  )
}
