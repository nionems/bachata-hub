"use server"

import { google, calendar_v3 } from "googleapis"
import { getDb } from '@/lib/firebase-admin'

// Update the getUpcomingEvents function to better handle the API key

export async function getUpcomingEvents(calendarId: string, maxResults = 10): Promise<EventWithImage[]> {
  try {
    console.log(`Fetching upcoming events for calendar ID: ${calendarId}`)

    // For public calendars, we can access them with an API key
    const calendar = google.calendar({ version: "v3" })

    // Verify API key is available
    if (!process.env.GOOGLE_API_KEY) {
      console.error("No Google API Key found in environment variables")
      return []
    }

    // Set up params with API key
    const params = {
      key: process.env.GOOGLE_API_KEY,
    }

    console.log("Using Google API Key for authentication")

    const now = new Date()
    console.log(`Current time: ${now.toISOString()}`)

    const response = await calendar.events.list({
      calendarId,
      timeMin: now.toISOString(),
      maxResults,
      singleEvents: true,
      orderBy: "startTime",
      ...params,
    })

    console.log(`Found ${response.data.items?.length || 0} upcoming events`)

    const events = response.data.items || []
    const eventsWithImages: EventWithImage[] = []

    // Add image to each event
    for (const event of events) {
      const eventWithImage = { ...event, image: await getEventImage(event) } as EventWithImage
      eventsWithImages.push(eventWithImage)
    }

    return eventsWithImages
  } catch (error) {
    console.error("Error fetching Google Calendar events:", error)
    return []
  }
}

// Map of cities to their calendar IDs and states
const cityCalendarMap = {
  'sydney': {
    id: '4ea35178b00a2daa33a492682e866bd67e8b83797a948a31caa8a37e2a982dce@group.calendar.google.com',
    state: 'NSW'
  },
  'melbourne': {
    id: '641b8d8fbee5ff9eb2402997e5990b3e52a737b134ec201748349884985c84f4@group.calendar.google.com',
    state: 'VIC'
  },
  'brisbane': {
    id: 'f0b5764410b23c93087a7d3ef5ed0d0a295ad2b811d10bb772533d7517d2fdc5@group.calendar.google.com',
    state: 'QLD'
  },
  'adelaide': {
    id: '6b95632fc6fe63530bbdd89c944d792009478636f5b2ce7ffc8718ccd500915f@group.calendar.google.com',
    state: 'SA'
  },
  'gold coast': {
    id: 'c9ed91c3930331387d69631072510838ec9155b75ca697065025d24e34cde78b@group.calendar.google.com',
    state: 'QLD'
  },
  'perth': {
    id: 'e521c86aed4060431cf6de7405315790dcca0a10d4779cc333835199f3724c16@group.calendar.google.com',
    state: 'WA'
  },
  'canberra': {
    id: '3a82a9f1ed5a4e865ed9f13b24a96004fe7c4b2deb07a422f068c70753f421eb@group.calendar.google.com',
    state: 'ACT'
  },
  'darwin': {
    id: '27319882e504521ffd07dca62fdf7a55f835bfb4233f4c096e787fa8e8fb881b@group.calendar.google.com',
    state: 'NT'
  },
  'hobart': {
    id: '2f92a58bc97f58a3285a05a474f222d22aaed327af7431f21c2ad1a681c9607b@group.calendar.google.com',
    state: 'TAS'
  }
}

// Function to get the user's city and state
export async function getUserLocation(): Promise<{ city: string; state: string }> {
  try {
    // For server-side actions, we'll use a different approach
    // Since this is called server-side, we can make direct external requests
    const response = await fetch('https://api.ipapi.com/api/check?access_key=free')
    const data = await response.json()
    const city = (data.city || 'Sydney').toLowerCase()
    let state = data.region_code || 'NSW'
    
    // Map region codes to state abbreviations
    const stateMap: { [key: string]: string } = {
      'NSW': 'NSW',
      'VIC': 'VIC', 
      'QLD': 'QLD',
      'WA': 'WA',
      'SA': 'SA',
      'TAS': 'TAS',
      'ACT': 'ACT',
      'NT': 'NT',
      // Full names
      'New South Wales': 'NSW',
      'Victoria': 'VIC',
      'Queensland': 'QLD', 
      'Western Australia': 'WA',
      'South Australia': 'SA',
      'Tasmania': 'TAS',
      'Australian Capital Territory': 'ACT',
      'Northern Territory': 'NT'
    }
    
    // Map the state if it exists in our mapping
    if (stateMap[state]) {
      state = stateMap[state]
    }
    
    // Additional check for South Australia by city
    if (city === 'adelaide' || city.includes('adelaide')) {
      state = 'SA'
    }
    
    console.log('Detected location:', { city, state, originalRegion: data.region_code })
    return { city, state }
  } catch (error) {
    console.error('Error getting user location:', error)
    return { city: 'sydney', state: 'NSW' } // Default to Sydney, NSW
  }
}

// Function to get the appropriate calendar ID based on user's location
export async function getLocalCalendarId(): Promise<string> {
  const { city, state } = await getUserLocation()
  
  // If user is in South Australia, use Adelaide calendar
  if (state === 'SA' || state === 'South Australia') {
    console.log('User is in South Australia, using Adelaide calendar')
    return cityCalendarMap.adelaide.id
  }
  
  // Otherwise, try to get calendar by city
  return cityCalendarMap[city as keyof typeof cityCalendarMap]?.id || cityCalendarMap.sydney.id
}

// Add caching for calendar events - reduced to 1 minute for faster updates
let weekEventsCache: any[] | null = null
let weekEventsCacheTimestamp: number = 0
const WEEK_EVENTS_CACHE_DURATION = 10 * 60 * 1000 // 10 minutes

// Per-state cache so geo-filtered homepage requests don't hit the API every time
const stateEventsCache: Record<string, { events: any[]; ts: number }> = {}

// Get events for the current week
export async function getWeekEvents(calendarId?: string, state?: string) {
  try {
    // Check cache first (unless specific calendar or state is requested)
    if (!calendarId && !state && weekEventsCache && Date.now() - weekEventsCacheTimestamp < WEEK_EVENTS_CACHE_DURATION) {
      console.log('Returning cached week events')
      return weekEventsCache
    }

    const apiKey = process.env.GOOGLE_API_KEY
    if (!apiKey) {
      console.error("GOOGLE_API_KEY environment variable is not set")
      return []
    }

    console.log("Using Google API Key for authentication")
    console.log("Current time:", new Date().toISOString())

    // Get the current date and end of week
    const now = new Date()
    const endOfWeek = new Date(now)
    endOfWeek.setDate(now.getDate() + 30) // Get events for the next 30 days
    endOfWeek.setHours(23, 59, 59, 999)
    console.log("End of week:", endOfWeek.toISOString())

    // If a specific calendar ID is provided, only fetch from that calendar
    if (calendarId) {
      return await fetchEventsFromCalendar(calendarId, now, endOfWeek, apiKey)
    }

    // If a state is provided, fetch from calendars in that state PLUS main calendar
    if (state) {
      const cached = stateEventsCache[state]
      if (cached && Date.now() - cached.ts < WEEK_EVENTS_CACHE_DURATION) {
        return cached.events
      }
      const stateCalendars = Object.values(cityCalendarMap).filter(cal => cal.state === state)
      const allEvents = []
      
      // Fetch from state-specific calendars
      for (const calendar of stateCalendars) {
        console.log(`Fetching events for ${state} calendar...`)
        const events = await fetchEventsFromCalendar(calendar.id, now, endOfWeek, apiKey)
        allEvents.push(...events)
      }
      
      // Also fetch from main calendar - events will be filtered by state based on location
      // Fetch from both the configured calendar ID and the primary calendar (email address)
      // This ensures events created on phone go to bachata.au@gmail.com are included
      const mainCalendarIds: string[] = []
      
      // Add configured calendar ID if set
      if (process.env.GOOGLE_CALENDAR_ID) {
        mainCalendarIds.push(process.env.GOOGLE_CALENDAR_ID)
      }
      
      // Also add primary calendar (email address) - this is where phone events usually go
      if (process.env.GOOGLE_CLIENT_EMAIL) {
        mainCalendarIds.push(process.env.GOOGLE_CLIENT_EMAIL)
      } else {
        // Fallback to bachata.au@gmail.com if GOOGLE_CLIENT_EMAIL not set
        mainCalendarIds.push('bachata.au@gmail.com')
      }
      
      // Remove duplicates
      const uniqueCalendarIds = [...new Set(mainCalendarIds)]
      
      for (const calendarId of uniqueCalendarIds) {
        console.log(`Fetching events from main calendar (${calendarId}) for state filtering...`)
        try {
          const mainEvents = await fetchEventsFromCalendar(calendarId, now, endOfWeek, apiKey)
          console.log(`Main calendar (${calendarId}) returned ${mainEvents.length} events (will be filtered by state: ${state})`)
          allEvents.push(...mainEvents)
        } catch (error) {
          console.error(`Error fetching from main calendar (${calendarId}):`, error)
        }
      }

      // Deduplicate by title + start date, keeping the copy with an image in its description
      {
        const hasImg = (e: any) => {
          if (!e?.description) return false
          const c = e.description.replace(/<[^>]*>/g, '')
          return /https:\/\/drive\.google\.com\/[^\s"']+/.test(c) || /(https?:\/\/[^\s"']+\.(jpg|jpeg|png|gif|webp))/i.test(c) || /\[image:/.test(c)
        }
        const dm = new Map<string, any>()
        for (const ev of allEvents) {
          const k = `${(ev.summary || '').toLowerCase().trim()}|${(ev.start?.dateTime || ev.start?.date || '').slice(0, 10)}`
          const ex = dm.get(k)
          if (!ex || (!hasImg(ex) && hasImg(ev))) dm.set(k, ev)
        }
        allEvents.length = 0
        allEvents.push(...dm.values())
      }

      // Merge Firestore events (same as the all-calendars path below)
      try {
        const db = getDb()
        const [scrapedSnap, manualSnap] = await Promise.all([
          db.collection('events').where('autoScraped', '==', true).where('published', '==', true).get(),
          db.collection('events').where('status', '==', 'approved').get(),
        ])
        const calendarTitles = new Set(allEvents.map((e: any) => (e.summary || '').toLowerCase().trim()))
        const firestoreEvents: any[] = []
        const seenIds = new Set<string>()
        const convertDoc = (doc: any) => {
          if (seenIds.has(doc.id)) return
          seenIds.add(doc.id)
          const d = doc.data()
          const dateStr = d.eventDate || d.startDate || ''
          if (!d.name || !dateStr) return
          if (calendarTitles.has(d.name.toLowerCase().trim())) return
          const start = new Date(`${dateStr}T${d.startTime || '00:00'}:00+10:00`)
          if (start < now) return
          firestoreEvents.push({
            id: `fs_${doc.id}`,
            summary: d.name,
            image: d.imageUrl || '',
            description: d.imageUrl ? `[image:${d.imageUrl}]\n${d.description || ''}` : (d.description || ''),
            location: d.location || '',
            start: { dateTime: start.toISOString() },
            end: { dateTime: new Date(`${dateStr}T${d.endTime || d.startTime || '02:00'}:00+10:00`).toISOString() },
            htmlLink: d.eventLink || d.ticketLink || '',
          })
        }
        scrapedSnap.docs.forEach(convertDoc)
        manualSnap.docs.forEach(convertDoc)
        if (firestoreEvents.length > 0) {
          allEvents.push(...firestoreEvents)
          allEvents.sort((a: any, b: any) => new Date(a.start?.dateTime || a.start?.date || 0).getTime() - new Date(b.start?.dateTime || b.start?.date || 0).getTime())
        }
      } catch (e) {
        console.error('[getWeekEvents/state] Failed to merge Firestore events:', e)
      }

      stateEventsCache[state] = { events: allEvents, ts: Date.now() }
      return allEvents
    }

    // Otherwise, fetch from all calendars in parallel
    const calendarEntries = Object.entries(cityCalendarMap)
    const calendarPromises = calendarEntries.map(async ([city, calendar]) => {
      console.log(`Fetching events for ${city} calendar...`)
      const events = await fetchEventsFromCalendar(calendar.id, now, endOfWeek, apiKey)
      return { city, events }
    })

    // Also fetch from the main bachata.au@gmail.com calendar(s)
    // Fetch from both the configured calendar ID and the primary calendar (email address)
    // This ensures events created on phone to bachata.au@gmail.com are included
    const mainCalendarIds: string[] = []
    
    // Add configured calendar ID if set
    if (process.env.GOOGLE_CALENDAR_ID) {
      mainCalendarIds.push(process.env.GOOGLE_CALENDAR_ID)
    }
    
    // Also add primary calendar (email address) - this is where phone events usually go
    if (process.env.GOOGLE_CLIENT_EMAIL) {
      mainCalendarIds.push(process.env.GOOGLE_CLIENT_EMAIL)
    } else {
      // Fallback to bachata.au@gmail.com if GOOGLE_CLIENT_EMAIL not set
      mainCalendarIds.push('bachata.au@gmail.com')
    }
    
    // Remove duplicates
    const uniqueCalendarIds = [...new Set(mainCalendarIds)]
    
    for (const calendarId of uniqueCalendarIds) {
      console.log(`Fetching events from main calendar: ${calendarId}`)
      const mainCalendarPromise = fetchEventsFromCalendar(calendarId, now, endOfWeek, apiKey)
        .then(events => {
          console.log(`Main calendar (${calendarId}) returned ${events.length} events`)
          return { city: `main-${calendarId}`, events }
        })
        .catch(error => {
          console.error(`Error fetching from main calendar (${calendarId}):`, error)
          return { city: `main-${calendarId}`, events: [] }
        })
      calendarPromises.push(mainCalendarPromise)
    }
    
    if (uniqueCalendarIds.length === 0) {
      console.warn('No main calendar configured - main calendar events will not be included')
    }

    const results = await Promise.all(calendarPromises)
    const rawEvents = results.flatMap(result => result.events)

    // Deduplicate across calendars: same title + same start date may appear in multiple calendars.
    // Keep the copy whose description contains an image URL; if neither (or both) do, keep the first seen.
    const hasImageInDesc = (event: any): boolean => {
      if (!event?.description) return false
      const clean = event.description.replace(/<[^>]*>/g, '')
      return (
        /https:\/\/drive\.google\.com\/[^\s"']+/.test(clean) ||
        /(https?:\/\/[^\s"']+\.(jpg|jpeg|png|gif|webp))/i.test(clean) ||
        /\[image:/.test(clean)
      )
    }
    const dedupeMap = new Map<string, any>()
    for (const event of rawEvents) {
      const startDay = (event.start?.dateTime || event.start?.date || '').slice(0, 10)
      const key = `${(event.summary || '').toLowerCase().trim()}|${startDay}`
      const existing = dedupeMap.get(key)
      if (!existing) {
        dedupeMap.set(key, event)
      } else if (!hasImageInDesc(existing) && hasImageInDesc(event)) {
        dedupeMap.set(key, event)
      }
    }
    const allEvents = [...dedupeMap.values()]

    // Sort all events by start time
    allEvents.sort((a, b) => {
      const aStart = a.start?.dateTime || a.start?.date
      const bStart = b.start?.dateTime || b.start?.date
      return new Date(aStart).getTime() - new Date(bStart).getTime()
    })

    console.log(`Found total of ${allEvents.length} events across all calendars`)

    // Log calendar breakdown for debugging
    results.forEach(({ city, events }) => {
      console.log(`Calendar "${city}": ${events.length} events`)
    })

    // Merge Firestore events (both auto-scraped and manually submitted) into the results
    try {
      const db = getDb()
      // Fetch all upcoming approved/published events from Firestore
      const [scrapedSnap, manualSnap] = await Promise.all([
        db.collection('events').where('autoScraped', '==', true).where('published', '==', true).get(),
        db.collection('events').where('status', '==', 'approved').get(),
      ])

      const calendarTitles = new Set(allEvents.map((e: any) => (e.summary || '').toLowerCase().trim()))
      const firestoreEvents: any[] = []
      const seenIds = new Set<string>()

      const convertDoc = (doc: any) => {
        if (seenIds.has(doc.id)) return
        seenIds.add(doc.id)
        const d = doc.data()
        const dateStr = d.eventDate || d.startDate || ''
        if (!d.name || !dateStr) return
        if (calendarTitles.has(d.name.toLowerCase().trim())) return
        const start = new Date(`${dateStr}T${d.startTime || '00:00'}:00+10:00`)
        if (start < now) return
        const end = new Date(`${dateStr}T${d.endTime || d.startTime || '02:00'}:00+10:00`)
        firestoreEvents.push({
          id: `fs_${doc.id}`,
          summary: d.name,
          image: d.imageUrl || '',
          description: d.imageUrl
            ? `[image:${d.imageUrl}]\n${d.description || ''}`
            : (d.description || ''),
          location: d.location || '',
          start: { dateTime: start.toISOString() },
          end: { dateTime: end.toISOString() },
          htmlLink: d.eventLink || d.ticketLink || '',
        })
      }

      scrapedSnap.docs.forEach(convertDoc)
      manualSnap.docs.forEach(convertDoc)

      if (firestoreEvents.length > 0) {
        console.log(`Merged ${firestoreEvents.length} Firestore events`)
        allEvents.push(...firestoreEvents)
        allEvents.sort((a: any, b: any) => {
          const aStart = a.start?.dateTime || a.start?.date || ''
          const bStart = b.start?.dateTime || b.start?.date || ''
          return new Date(aStart).getTime() - new Date(bStart).getTime()
        })
      }
    } catch (e) {
      console.error('[getWeekEvents] Failed to merge Firestore events:', e)
    }

    // Update cache for general requests
    if (!calendarId && !state) {
      weekEventsCache = allEvents
      weekEventsCacheTimestamp = Date.now()
      console.log('Updated week events cache')
    }

    return allEvents
  } catch (error) {
    console.error("Error in getWeekEvents:", error)
    return []
  }
}

// Helper function to fetch events from a single calendar
// Uses API key for public calendars, service account for private calendars
async function fetchEventsFromCalendar(calendarId: string, startDate: Date, endDate: Date, apiKey: string) {
  try {
    // Check if this is a private calendar (email address) that needs service account auth
    const isPrivateCalendar = (calendarId.includes('@gmail.com') || calendarId.includes('@')) && !calendarId.includes('@group.calendar.google.com')
    
    if (isPrivateCalendar && process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
      // Use service account authentication for private calendars
      console.log(`Using service account auth for private calendar: ${calendarId}`)
      const { google } = await import('googleapis')
      
      const auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: process.env.GOOGLE_CLIENT_EMAIL,
          private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        },
        scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
      })

      const calendar = google.calendar({ version: 'v3', auth })
      
      const response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: startDate.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
        maxResults: 250,
      })

      const events = response.data.items || []
      console.log(`Found ${events.length} events in private calendar ${calendarId}`)
      
      // Log events for debugging
      if (events.length > 0) {
        console.log('Private calendar events found:')
        events.forEach((event: any) => {
          const eventStart = event.start?.dateTime || event.start?.date
          console.log(`- ${event.summary} (${eventStart})`)
        })
      }
      
      return events
    } else {
      // Use API key for public calendars
      const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?` +
        `key=${apiKey}&` +
        `timeMin=${startDate.toISOString()}&` +
        `timeMax=${endDate.toISOString()}&` +
        `singleEvents=true&` +
        `orderBy=startTime&` +
        `maxResults=250`

      console.log(`Fetching events for public calendar: ${calendarId}`)
      const response = await fetch(url)

      if (!response.ok) {
        const errorData = await response.json()
        console.error(`Error fetching events for calendar ${calendarId}:`, errorData)
        
        // If API key fails and it's an email, try service account as fallback
        if (calendarId.includes('@') && process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
          console.log(`API key failed, retrying with service account auth for ${calendarId}`)
          const { google } = await import('googleapis')
          
          const auth = new google.auth.GoogleAuth({
            credentials: {
              client_email: process.env.GOOGLE_CLIENT_EMAIL,
              private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            },
            scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
          })

          const calendar = google.calendar({ version: 'v3', auth })
          
          try {
            const serviceAccountResponse = await calendar.events.list({
              calendarId: calendarId,
              timeMin: startDate.toISOString(),
              timeMax: endDate.toISOString(),
              singleEvents: true,
              orderBy: 'startTime',
              maxResults: 250,
            })

            const events = serviceAccountResponse.data.items || []
            console.log(`Found ${events.length} events using service account for ${calendarId}`)
            return events
          } catch (serviceAccountError) {
            console.error(`Service account auth also failed for ${calendarId}:`, serviceAccountError)
            return []
          }
        }
        return []
      }

      const data = await response.json()
      const events = data.items || []
      console.log(`Found ${events.length} events for calendar ${calendarId}`)
      
      // Log each event's details with more detail for debugging
      if (events.length > 0) {
        console.log('Events found:')
        events.forEach((event: any) => {
          const eventStart = event.start?.dateTime || event.start?.date
          const eventEnd = event.end?.dateTime || event.end?.date
          console.log('Event:', {
            id: event.id,
            summary: event.summary,
            start: eventStart,
            end: eventEnd,
            description: event.description?.substring(0, 100) + '...',
            location: event.location,
            calendarId: calendarId
          })
        })
      } else {
        console.log(`No events found for calendar ${calendarId}`)
      }
      
      return events
    }
  } catch (error) {
    console.error(`Error fetching events for calendar ${calendarId}:`, error)
    return []
  }
}

// Make this function async to comply with Server Actions requirements
export async function getEventImage(event: any): Promise<string> {
  const title = event?.summary?.toLowerCase() || ""
  
  // First check if there's an image URL in the description
  if (event?.description) {
    // Clean the description of any HTML tags
    const cleanDescription = event.description.replace(/<[^>]*>/g, '')
    
    // Look for Google Drive URLs first
    const driveMatch = cleanDescription.match(/https:\/\/drive\.google\.com\/[^\s"']+/)
    if (driveMatch) {
      const driveUrl = driveMatch[0].trim()
      // Convert Google Drive URL to direct image URL
      const fileId = driveUrl.match(/\/d\/([^\/]+)/)?.[1] || driveUrl.match(/id=([^&]+)/)?.[1]
      if (fileId) {
        return `https://drive.google.com/uc?export=view&id=${fileId}`
      }
    }

    // Look for direct image URLs
    const urlMatch = cleanDescription.match(/(https?:\/\/[^\s"']+\.(jpg|jpeg|png|gif|webp))/i)
    if (urlMatch) {
      return urlMatch[0].trim()
    }

    // Look for [image:URL] format
    const imageMatch = cleanDescription.match(/\[image:(.*?)\]/)
    if (imageMatch && imageMatch[1]) {
      return imageMatch[1].trim()
    }
  }

  // Fallback to local images
  if (title.includes('team latin central')) {
    return '/images/placeholder.svg'
  }
  if (title.includes('sydney') && title.includes('bachata') && title.includes('festival')) {
    return '/images/SIBF2025.jpg'
  }
  if (title.includes('world') && title.includes('bachata')) {
    return '/images/world_bachata.png'
  }
  if (title.includes('suave')) {
    return '/images/suave.jpeg'
  }
  if (title.includes('ts')) {
    return '/images/ts.png'
  }
  if (title.includes('vivaz')) {
    return '/images/vivaz.webp'
  }

  return '/images/placeholder.svg'
}

// Define a custom type that extends Schema$Event to include our image property
interface EventWithImage extends calendar_v3.Schema$Event {
  image?: string;
  website?: string;
}

export async function getNearestEvent(calendarId: string): Promise<EventWithImage | null> {
  const events = await getUpcomingEvents(calendarId, 1)
  const event = events.length > 0 ? events[0] : null

  // If we have an event, add the image property
  if (event) {
    const eventWithImage = event as EventWithImage
    eventWithImage.image = await getEventImage(event)
    return eventWithImage
  }

  return null
}

// New function to get this weekend's events
export async function getWeekendEvents(calendarId: string): Promise<EventWithImage[]> {
  try {
    if (!calendarId) {
      console.warn('No calendar ID provided to getWeekendEvents');
      return [];
    }

    // For public calendars, we can access them with an API key
    const calendar = google.calendar({ version: "v3" });

    // Verify API key is available
    if (!process.env.GOOGLE_API_KEY) {
      console.warn("No Google API Key found in environment variables");
      return [];
    }

    // Set up params with API key
    const params = {
      key: process.env.GOOGLE_API_KEY,
    };

    // Get the current date and end of weekend
    const now = new Date();
    const endOfWeekend = new Date(now);
    
    // If it's already Saturday or Sunday, get events for the rest of the weekend
    if (now.getDay() === 6) { // Saturday
      endOfWeekend.setDate(now.getDate() + 1); // End of Sunday
    } else if (now.getDay() === 0) { // Sunday
      endOfWeekend.setDate(now.getDate()); // End of today
    } else {
      // If it's a weekday, get events for the upcoming weekend
      endOfWeekend.setDate(now.getDate() + (6 - now.getDay())); // Next Saturday
    }
    
    endOfWeekend.setHours(23, 59, 59, 999);

    const response = await calendar.events.list({
      calendarId,
      timeMin: now.toISOString(),
      timeMax: endOfWeekend.toISOString(),
      singleEvents: true,
      orderBy: "startTime",
      ...params,
    });

    const events = response.data.items || [];
    const eventsWithImages: EventWithImage[] = [];
    
    // Add image and website to each event
    for (const event of events) {
      const eventWithImage = { ...event, image: await getEventImage(event) } as EventWithImage;

      // Try to extract website URL from description
      if (event.description) {
        const urlMatch = event.description.match(/https?:\/\/[^\s]+/);
        if (urlMatch) {
          eventWithImage.website = urlMatch[0];
        }
      }
      
      eventsWithImages.push(eventWithImage);
    }

    return eventsWithImages;
  } catch (error) {
    console.error("Error fetching weekend events:", error);
    return [];
  }
}

// New function to get filtered events
export async function getFilteredEvents(
  calendarId: string,
  filters: {
    keyword?: string
    eventType?: string
    location?: string
    startDate?: string
    endDate?: string
  },
): Promise<EventWithImage[]> {
  try {
    // For public calendars, we can access them with an API key
    const calendar = google.calendar({ version: "v3" })

    // Set up params with API key if available
    const params: any = {}
    if (process.env.GOOGLE_API_KEY) {
      params.key = process.env.GOOGLE_API_KEY
    }

    // Set up time range
    const now = new Date()
    let timeMin = now.toISOString()
    let timeMax = undefined

    // If start date is provided, use it
    if (filters.startDate) {
      const startDate = new Date(filters.startDate)
      startDate.setHours(0, 0, 0, 0)
      timeMin = startDate.toISOString()
    }

    // If end date is provided, use it
    if (filters.endDate) {
      const endDate = new Date(filters.endDate)
      endDate.setHours(23, 59, 59, 999)
      timeMax = endDate.toISOString()
    }

    // Get events from Google Calendar
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: "startTime",
      ...params,
    })

    const events = response.data.items || []
    const eventsWithImages: EventWithImage[] = []

    // Add image and website to each event
    for (const event of events) {
      const eventWithImage = { ...event, image: await getEventImage(event) } as EventWithImage

      // Try to extract website URL from description
      if (event.description) {
        const urlMatch = event.description.match(/https?:\/\/[^\s]+/)
        if (urlMatch) {
          eventWithImage.website = urlMatch[0]
        }
      }

      // Apply filters
      let includeEvent = true

      if (filters.keyword) {
        const keyword = filters.keyword.toLowerCase()
        const title = event.summary?.toLowerCase() || ""
        const description = event.description?.toLowerCase() || ""
        includeEvent = includeEvent && (title.includes(keyword) || description.includes(keyword))
      }

      if (filters.eventType) {
        const eventType = filters.eventType.toLowerCase()
        const title = event.summary?.toLowerCase() || ""
        includeEvent = includeEvent && title.includes(eventType)
      }

      if (filters.location) {
        const location = filters.location.toLowerCase()
        const eventLocation = event.location?.toLowerCase() || ""
        includeEvent = includeEvent && eventLocation.includes(location)
      }

      if (includeEvent) {
        eventsWithImages.push(eventWithImage)
      }
    }

    return eventsWithImages
  } catch (error) {
    console.error("Error fetching filtered events:", error)
    return []
  }
}
