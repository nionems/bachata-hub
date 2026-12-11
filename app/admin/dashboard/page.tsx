'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { School } from '@/types/school'
import { collection, getDocs, addDoc, doc, deleteDoc } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { getWeekEvents } from '@/lib/calendar'
import { formatEvents } from '@/utils/formatEvents'
import { Calendar, MapPin, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Media } from '@/types/media'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import MediaForm from '@/components/MediaForm'
import { MediaCard } from '@/components/MediaCard'
import { useConfirmation, ConfirmationDialog } from '@/components/ui/confirmation-dialog'



// Add Event type
interface Event {
  id: string
  name: string
  eventDate: string
  startTime: string
  endTime: string
  location: string
  city: string
  state: string
  description: string
  price?: string
  danceStyles?: string
  imageUrl?: string
  eventLink?: string
  ticketLink?: string
  published?: boolean
}

// Add Festival interface
interface Festival {
  id: string
  name: string
  startDate: string
  endDate: string
  location: string
  state: string
  country?: string
  address?: string
  eventLink?: string
  price: string
  ticketLink?: string
  danceStyles: string[] | string
  imageUrl: string
  description?: string
  ambassadorCode?: string
  googleMapLink?: string
  published: boolean
  featured?: 'yes' | 'no'
  status?: 'pending' | 'approved' | 'rejected'
  instagramLink?: string
  facebookLink?: string
}

// Add Instructor interface
interface Instructor {
  id: string
  name: string
  location: string
  state: string
  imageUrl: string
  comment?: string
  danceStyles: string[] | string
  emailLink?: string
  facebookLink?: string
  instagramLink?: string
  privatePricePerHour?: string
  createdAt: string
  updatedAt: string
  status?: 'pending' | 'approved' | 'rejected'
}

interface Shop {
  id: string;
  name: string;
  location: string;
  state: string;
  address: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  instagramUrl: string;
  facebookUrl: string;
  price: string;
  condition: string;
  comment: string;
  discountCode: string;
  imageUrl: string;
  googleMapLink: string;
  info: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  danceStyles?: string[];
}

// Add DJ interface
interface DJ {
  id: string
  name: string
  location: string
  state: string
  email: string
  danceStyles: string[]
  imageUrl: string
  comment: string
  instagramLink: string
  facebookLink: string
  musicLink: string
  status?: 'pending' | 'approved' | 'rejected'
  createdAt: string
  updatedAt: string
}

// Add Competition interface
interface Competition {
  id: string
  name: string
  organizer: string
  email: string
  startDate: string
  endDate: string
  location: string
  state: string
  address: string
  eventLink: string
  price: string
  ticketLink: string
  resultLink: string
  danceStyles: string[]
  imageUrl: string
  comment: string
  googleMapLink: string
  categories: string[]
  level: string[]
  status?: 'pending' | 'approved' | 'rejected'
  published?: boolean
  socialLink: string
  instagramLink: string
  facebookLink: string
  createdAt: string
  updatedAt: string
}

// Add Accommodation interface
interface Accommodation {
  id: string
  name: string
  location: string
  state: string
  address: string
  contactInfo: string
  email: string
  website: string
  price: string
  rooms: string
  capacity: string
  imageUrl: string
  comment: string
  googleMapLink: string
  createdAt: string
  updatedAt: string
}



// Add User interface at the top with other interfaces
interface User {
  id: string
  email: string
  displayName?: string
  name?: string
  createdAt?: Date
  subscribedAt?: string
}

function AdminDashboardContent() {
  const [schools, setSchools] = useState<School[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [festivals, setFestivals] = useState<Festival[]>([])
  const [instructors, setInstructors] = useState<Instructor[]>([])
  const [djs, setDJs] = useState<DJ[]>([])
  const [shops, setShops] = useState<Shop[]>([])
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [accommodations, setAccommodations] = useState<Accommodation[]>([])
  const [mediaList, setMediaList] = useState<Media[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { confirm, close, isOpen, config } = useConfirmation()
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [activeTab, setActiveTab] = useState('schools')
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [shopStatusFilter, setShopStatusFilter] = useState('pending')
  const [competitionStatusFilter, setCompetitionStatusFilter] = useState('all')
  const [djStatusFilter, setDJStatusFilter] = useState('all')
  const router = useRouter()
  const searchParams = useSearchParams()

  // Check for tab query parameter on mount and when searchParams change
  useEffect(() => {
    const tab = searchParams?.get('tab')
    if (tab && ['schools', 'events', 'festivals', 'instructors', 'djs', 'competitions', 'shops', 'accommodations', 'media', 'users', 'featured-events', 'school-analytics', 'instructor-analytics', 'dj-analytics', 'media-analytics', 'enquiries'].includes(tab)) {
      setActiveTab(tab)
      // If refresh parameter is present, force refresh the data
      if (searchParams?.get('refresh') === 'true') {
        // Remove the query parameters from URL without reloading
        router.replace('/admin/dashboard')
      }
    }
  }, [searchParams, router])

  // useEffect(() => {
  //   checkAuth()
  // }, [checkAuth])

  

  useEffect(() => {
    if (activeTab === 'schools') {
      fetchSchools()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'events') {
      fetchDbEvents()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'festivals') {
      fetchFestivals()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'instructors') {
      fetchInstructors()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'djs') {
      fetchDJs()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'shops') {
      fetchShops()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'media') {
      fetchMedia()
    }
  }, [activeTab])

  useEffect(() => {
    const loadShops = async () => {
      try {
        await fetchShops()
      } catch (err) {
        console.error('Error loading shops:', err)
        setError('Failed to load shops')
      }
    }
    loadShops()
  }, [])

  useEffect(() => {
    if (activeTab === 'competitions') {
      fetchCompetitions()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'accommodations') {
      fetchAccommodations()
    }
  }, [activeTab])

  // Initial load of schools (default tab)
  useEffect(() => {
    fetchSchools()
  }, [])

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers()
    }
  }, [activeTab])

  // const checkAuth = async () => {
  //   try {
  //     const response = await fetch('/api/auth/check', {
  //       credentials: 'include'
  //     })
      
  //     if (!response.ok) {
  //       router.replace('/admin/login')
  //       return
  //     }

  //     // Only fetch schools if authenticated
  //     fetchSchools()
  //   } catch (err) {
  //     router.replace('/admin/login')
  //   }
  // }
  

  const [isSyncing, setIsSyncing] = useState(false)

  const handleSyncCalendar = async () => {
    setIsSyncing(true)
    try {
      const res = await fetch('/api/cron/sync-calendar', { credentials: 'include' })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Calendar synced')
      } else {
        toast.error(data.error || 'Sync failed')
      }
    } catch {
      toast.error('Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error('Logout failed')
      }

      // Force a complete page reload and redirect
      window.location.href = '/admin/login'
    } catch (err) {
      console.error('Logout failed:', err)
      setError('Failed to logout. Please try again.')
    }
  }

  const fetchSchools = async () => {
    try {
      console.log('Fetching schools...')
      const response = await fetch('/api/schools?admin=true')
      if (!response.ok) throw new Error('Failed to fetch schools')
      const data = await response.json()
      console.log('Fetched schools data:', data)
      console.log('Number of schools fetched:', data.length)
      setSchools(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDbEvents = async () => {
    try {
      setIsLoading(true)
      console.log('Fetching events from admin API...')
      const response = await fetch('/api/admin/events')
      if (!response.ok) throw new Error('Failed to fetch events')
      const data = await response.json()
      console.log('Fetched events data:', data)
      console.log('Number of events fetched:', data.length)
      
      // Sort events by date (earliest first)
      const sortedEvents = data.sort((a: Event, b: Event) => {
        const dateA = new Date(a.eventDate).getTime()
        const dateB = new Date(b.eventDate).getTime()
        return dateA - dateB
      })
      
      setEvents(sortedEvents)
    } catch (err) {
      setError('Failed to load events')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchFestivals = async () => {
    try {
      console.log('Fetching festivals...')
      setIsLoading(true)
      const response = await fetch('/api/festivals?admin=true')
      console.log('Festivals response status:', response.status)
      if (!response.ok) throw new Error('Failed to fetch festivals')
      const data = await response.json()
      console.log('Fetched festivals data:', data)
      
      // Sort festivals by start date (earliest first)
      const sortedFestivals = data.sort((a: Festival, b: Festival) => {
        const dateA = new Date(a.startDate).getTime()
        const dateB = new Date(b.startDate).getTime()
        return dateA - dateB
      })
      
      console.log('Sorted festivals:', sortedFestivals)
      setFestivals(sortedFestivals)
    } catch (err) {
      console.error('Error fetching festivals:', err)
      setError('Failed to load festivals')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchInstructors = async () => {
    try {
      setIsLoading(true)
      console.log('Fetching instructors from API...')
      const response = await fetch('/api/instructors?admin=true')
      if (!response.ok) throw new Error('Failed to fetch instructors')
      const instructorsList = await response.json()
      
      console.log('Fetched instructors from API:', instructorsList.length)
      console.log('Sample instructor data:', instructorsList[0])
      
      // Sort instructors alphabetically by name
      const sortedInstructors = instructorsList.sort((a: Instructor, b: Instructor) => 
        a.name.localeCompare(b.name)
      )
      
      setInstructors(sortedInstructors)
    } catch (err) {
      console.error('Error fetching instructors:', err)
      setError('Failed to load instructors')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchShops = async () => {
    try {
      setIsLoading(true)
      console.log('Fetching shops from admin API...')
      // Add cache-busting to ensure fresh data
      const response = await fetch(`/api/admin/shops?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache'
        }
      })
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Failed to fetch shops:', errorText)
        throw new Error('Failed to fetch shops')
      }
      const data = await response.json()
      console.log('Fetched shops data:', data)
      console.log('Number of shops fetched:', data.length)
      console.log('Shops status breakdown:', {
        all: data.length,
        pending: data.filter((s: Shop) => s.status === 'pending').length,
        approved: data.filter((s: Shop) => s.status === 'approved').length,
        rejected: data.filter((s: Shop) => s.status === 'rejected').length,
        noStatus: data.filter((s: Shop) => !s.status).length
      })
      setShops(data)
      setError(null)
    } catch (err) {
      console.error('Error fetching shops:', err)
      setError('Failed to load shops')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchDJs = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/djs?admin=true')
      if (!response.ok) throw new Error('Failed to fetch DJs')
      const data = await response.json()
      setDJs(data)
    } catch (err) {
      console.error('Error fetching DJs:', err)
      setError('Failed to load DJs')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCompetitions = async () => {
    try {
      setIsLoading(true)
      console.log('Fetching competitions from admin API...')
      const response = await fetch('/api/admin/competitions')
      if (!response.ok) throw new Error('Failed to fetch competitions')
      const data = await response.json()
      console.log('Fetched competitions data:', data)
      console.log('Number of competitions fetched:', data.length)
      
      // Sort competitions by date
      const sortedCompetitions = data.sort((a: Competition, b: Competition) => {
        const dateA = new Date(a.startDate).getTime()
        const dateB = new Date(b.startDate).getTime()
        return dateA - dateB
      })

      setCompetitions(sortedCompetitions)
    } catch (err) {
      console.error('Error fetching competitions:', err)
      setError('Failed to load competitions')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAccommodations = async () => {
    setIsLoading(true)
    setError(null)
    try {
      console.log('Starting to fetch accommodations...')
      const response = await fetch('/api/accommodations')
      console.log('API Response status:', response.status)
      
      if (!response.ok) {
        console.error('API Response not OK:', response.status, response.statusText)
        throw new Error('Failed to fetch accommodations')
      }
      
      const data = await response.json()
      console.log('Fetched accommodations data:', data)
      console.log('Number of accommodations:', data.length)
      
      if (!Array.isArray(data)) {
        console.error('Received data is not an array:', data)
        throw new Error('Invalid data format received')
      }
      
      setAccommodations(data)
      console.log('Accommodations state updated')
    } catch (err) {
      console.error('Error in fetchAccommodations:', err)
      setError('Failed to load accommodations: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Accommodation',
      description: 'Are you sure you want to delete this accommodation? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/accommodations/${id}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            throw new Error('Failed to delete accommodation');
          }

          setAccommodations(accommodations.filter(acc => acc.id !== id));
          toast.success('Accommodation deleted successfully');
        } catch (error) {
          console.error('Error deleting accommodation:', error);
          toast.error('Failed to delete accommodation');
        }
      }
    });
  };

  const handleDeleteEvent = async (eventId: string) => {
    confirm({
      title: 'Delete Event',
      description: 'Are you sure you want to delete this event? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/events/${eventId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete event')
          
          // Refresh events list
          fetchDbEvents()
        } catch (err) {
          console.error('Failed to delete event:', err)
          setError('Failed to delete event')
        }
      }
    });
  }

  const handleToggleEventPublished = async (eventId: string, currentPublished: boolean) => {
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          published: !currentPublished,
        }),
      })

      if (!response.ok) throw new Error('Failed to update event')
      
      // Refresh events list
      fetchDbEvents()
      toast.success(`Event ${!currentPublished ? 'published' : 'unpublished'} successfully`)
    } catch (err) {
      console.error('Failed to update event:', err)
      toast.error('Failed to update event')
    }
  }

  const handleDeleteFestival = async (festivalId: string) => {
    confirm({
      title: 'Delete Festival',
      description: 'Are you sure you want to delete this festival? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/festivals/${festivalId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete festival')
          
          // Refresh festivals list
          fetchFestivals()
        } catch (err) {
          console.error('Failed to delete festival:', err)
          setError('Failed to delete festival')
        }
      }
    });
  }

  const handleTogglePublished = async (festivalId: string, currentPublished: boolean) => {
    try {
      const response = await fetch(`/api/festivals/${festivalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          published: !currentPublished,
        }),
      })

      if (!response.ok) throw new Error('Failed to update festival')
      
      // Refresh festivals list
      fetchFestivals()
      toast.success(`Festival ${!currentPublished ? 'published' : 'unpublished'} successfully`)
    } catch (err) {
      console.error('Failed to update festival:', err)
      toast.error('Failed to update festival')
    }
  }

  const handleApproveFestival = async (festivalId: string) => {
    try {
      const response = await fetch(`/api/festivals/${festivalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved' }),
      })

      if (!response.ok) throw new Error('Failed to approve festival')
      
      // Refresh festivals list
      fetchFestivals()
      toast.success('Festival approved successfully')
    } catch (err) {
      console.error('Failed to approve festival:', err)
      toast.error('Failed to approve festival')
    }
  }

  const handleRejectFestival = async (festivalId: string) => {
    try {
      const response = await fetch(`/api/festivals/${festivalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' }),
      })

      if (!response.ok) throw new Error('Failed to reject festival')
      
      // Refresh festivals list
      fetchFestivals()
      toast.success('Festival rejected successfully')
    } catch (err) {
      console.error('Failed to reject festival:', err)
      toast.error('Failed to reject festival')
    }
  }

  const handleDeleteInstructor = async (instructorId: string) => {
    confirm({
      title: 'Delete Instructor',
      description: 'Are you sure you want to delete this instructor? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/instructors/${instructorId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete instructor')
          fetchInstructors()
        } catch (err) {
          console.error('Failed to delete instructor:', err)
          setError('Failed to delete instructor')
        }
      }
    });
  }

  const handleApproveInstructor = async (instructorId: string) => {
    try {
      const response = await fetch(`/api/instructors/${instructorId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved' }),
      })

      if (!response.ok) throw new Error('Failed to approve instructor')
      
      // Refresh instructors list
      fetchInstructors()
      toast.success('Instructor approved successfully')
    } catch (err) {
      console.error('Failed to approve instructor:', err)
      toast.error('Failed to approve instructor')
    }
  }

  const handleRejectInstructor = async (instructorId: string) => {
    try {
      const response = await fetch(`/api/instructors/${instructorId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' }),
      })

      if (!response.ok) throw new Error('Failed to reject instructor')
      
      // Refresh instructors list
      fetchInstructors()
      toast.success('Instructor rejected successfully')
    } catch (err) {
      console.error('Failed to reject instructor:', err)
      toast.error('Failed to reject instructor')
    }
  }

  const handleDeleteShop = async (shopId: string) => {
    confirm({
      title: 'Delete Shop',
      description: 'Are you sure you want to delete this shop? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/shops/${shopId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete shop')
          
          // Refresh shops list
          await fetchShops()
        } catch (err) {
          console.error('Failed to delete shop:', err)
          setError('Failed to delete shop')
        }
      }
    });
  }

  const handleApproveShop = async (shopId: string) => {
    confirm({
      title: 'Approve Shop',
      description: 'Are you sure you want to approve this shop? It will be published on the website.',
      type: 'approve',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/shops/${shopId}/approve`, {
            method: 'POST',
          })

          if (!response.ok) throw new Error('Failed to approve shop')
          
          // Refresh shops list
          await fetchShops()
          toast.success('Shop approved successfully')
        } catch (err) {
          console.error('Failed to approve shop:', err)
          toast.error('Failed to approve shop')
        }
      }
    });
  }

  const handleRejectShop = async (shopId: string) => {
    confirm({
      title: 'Reject Shop',
      description: 'Are you sure you want to reject this shop? It will not be published.',
      type: 'reject',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/shops/${shopId}/reject`, {
            method: 'POST',
          })

          if (!response.ok) throw new Error('Failed to reject shop')
          
          // Refresh shops list
          await fetchShops()
          toast.success('Shop rejected successfully')
        } catch (err) {
          console.error('Failed to reject shop:', err)
          toast.error('Failed to reject shop')
        }
      }
    });
  }

  const handleDeleteDJ = async (djId: string) => {
    confirm({
      title: 'Delete DJ',
      description: 'Are you sure you want to delete this DJ? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/djs/${djId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete DJ')
          fetchDJs()
        } catch (err) {
          console.error('Failed to delete DJ:', err)
          setError('Failed to delete DJ')
        }
      }
    });
  }

  const handleApproveDJ = async (djId: string) => {
    try {
      const response = await fetch(`/api/djs/${djId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved' }),
      })

      if (!response.ok) throw new Error('Failed to approve DJ')
      
      // Refresh DJs list
      fetchDJs()
      toast.success('DJ approved successfully')
    } catch (err) {
      console.error('Failed to approve DJ:', err)
      toast.error('Failed to approve DJ')
    }
  }

  const handleRejectDJ = async (djId: string) => {
    try {
      const response = await fetch(`/api/djs/${djId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' }),
      })

      if (!response.ok) throw new Error('Failed to reject DJ')
      
      // Refresh DJs list
      fetchDJs()
      toast.success('DJ rejected successfully')
    } catch (err) {
      console.error('Failed to reject DJ:', err)
      toast.error('Failed to reject DJ')
    }
  }

  const handleDeleteCompetition = async (competitionId: string) => {
    confirm({
      title: 'Delete Competition',
      description: 'Are you sure you want to delete this competition? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          console.log('Attempting to delete competition:', competitionId)
          const response = await fetch(`/api/competitions/${competitionId}`, {
            method: 'DELETE',
          })

          console.log('Delete response status:', response.status)
          console.log('Delete response ok:', response.ok)

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
            console.error('Delete competition error response:', errorData)
            throw new Error(errorData.error || `Failed to delete competition (${response.status})`)
          }
          
          // Refresh competitions list
          fetchCompetitions()
          toast.success('Competition deleted successfully')
        } catch (err) {
          console.error('Failed to delete competition:', err)
          toast.error(err instanceof Error ? err.message : 'Failed to delete competition')
        }
      }
    });
  }

  const handleApproveCompetition = async (competitionId: string) => {
    try {
      console.log('Attempting to approve competition:', competitionId)
      const response = await fetch(`/api/competitions/${competitionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved', published: true }),
      })

      console.log('Approve response status:', response.status)
      console.log('Approve response ok:', response.ok)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Approve competition error response:', errorData)
        throw new Error(errorData.error || `Failed to approve competition (${response.status})`)
      }
      
      // Refresh competitions list
      fetchCompetitions()
      toast.success('Competition approved successfully')
    } catch (err) {
      console.error('Failed to approve competition:', err)
      toast.error(err instanceof Error ? err.message : 'Failed to approve competition')
    }
  }

  const handleRejectCompetition = async (competitionId: string) => {
    try {
      console.log('Attempting to reject competition:', competitionId)
      const response = await fetch(`/api/competitions/${competitionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected', published: false }),
      })

      console.log('Reject response status:', response.status)
      console.log('Reject response ok:', response.ok)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Reject competition error response:', errorData)
        throw new Error(errorData.error || `Failed to reject competition (${response.status})`)
      }
      
      // Refresh competitions list
      fetchCompetitions()
      toast.success('Competition rejected successfully')
    } catch (err) {
      console.error('Failed to reject competition:', err)
      toast.error(err instanceof Error ? err.message : 'Failed to reject competition')
    }
  }

  const handleDeleteSchool = async (schoolId: string) => {
    confirm({
      title: 'Delete School',
      description: 'Are you sure you want to delete this school? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/schools/${schoolId}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete school')
          
          // Refresh schools list
          fetchSchools()
          toast.success('School deleted successfully')
        } catch (err) {
          console.error('Failed to delete school:', err)
          toast.error('Failed to delete school')
        }
      }
    });
  }

  const handleApproveSchool = async (schoolId: string) => {
    try {
      const response = await fetch(`/api/schools/${schoolId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved' }),
      })

      if (!response.ok) throw new Error('Failed to approve school')
      
      // Refresh schools list
      fetchSchools()
      toast.success('School approved successfully')
    } catch (err) {
      console.error('Failed to approve school:', err)
      toast.error('Failed to approve school')
    }
  }

  const handleRejectSchool = async (schoolId: string) => {
    try {
      const response = await fetch(`/api/schools/${schoolId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' }),
      })

      if (!response.ok) throw new Error('Failed to reject school')
      
      // Refresh schools list
      fetchSchools()
      toast.success('School rejected successfully')
    } catch (err) {
      console.error('Failed to reject school:', err)
      toast.error('Failed to reject school')
    }
  }

  const fetchMedia = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/media?admin=true')
      if (!response.ok) throw new Error('Failed to fetch media')
      const data = await response.json()
      setMediaList(data)
    } catch (err) {
      console.error('Error fetching media:', err)
      setError('Failed to load media')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'media') {
      fetchMedia()
    }
  }, [activeTab])

  const handleDeleteMedia = async (id: string) => {
    confirm({
      title: 'Delete Media',
      description: 'Are you sure you want to delete this media? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/media/${id}`, {
            method: 'DELETE',
          })

          if (!response.ok) throw new Error('Failed to delete media')
          
          setMediaList(mediaList.filter(media => media.id !== id))
          toast.success('Media deleted successfully')
        } catch (error) {
          console.error('Error deleting media:', error)
          toast.error('Failed to delete media')
        }
      }
    });
  }

  const handleApproveMedia = async (mediaId: string) => {
    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'approved' }),
      })

      if (!response.ok) throw new Error('Failed to approve media')
      
      // Refresh media list
      fetchMedia()
      toast.success('Media approved successfully')
    } catch (err) {
      console.error('Failed to approve media:', err)
      toast.error('Failed to approve media')
    }
  }

  const handleRejectMedia = async (mediaId: string) => {
    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'rejected' }),
      })

      if (!response.ok) throw new Error('Failed to reject media')
      
      // Refresh media list
      fetchMedia()
      toast.success('Media rejected successfully')
    } catch (err) {
      console.error('Failed to reject media:', err)
      toast.error('Failed to reject media')
    }
  }

  const addTestMedia = async () => {
    try {
      const testMedia = {
        name: "Test Media",
        location: "New York",
        state: "NY",
        contact: "test@example.com",
        imageUrl: "/placeholder-media.jpg",
        comment: "This is a test media entry",
        instagramLink: "https://instagram.com/test",
        facebookLink: "https://facebook.com/test",
        emailLink: "test@example.com",
        mediaLink: "https://example.com/test",
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const mediaCollection = collection(db, 'medias')
      const docRef = await addDoc(mediaCollection, testMedia)
      console.log('Test media added with ID:', docRef.id)
      toast.success('Test media added successfully')
      fetchMedia() // Refresh the media list
    } catch (error) {
      console.error('Error adding test media:', error)
      toast.error('Failed to add test media')
    }
  }

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      const usersCollection = collection(db, 'users')
      const usersSnapshot = await getDocs(usersCollection)
      const usersList = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
      })) as User[]
      // Sort users alphabetically by name (displayName or name)
      const sortedUsers = usersList.sort((a, b) => {
        const nameA = (a.displayName || a.name || '').toLowerCase()
        const nameB = (b.displayName || b.name || '').toLowerCase()
        return nameA.localeCompare(nameB)
      })
      setUsers(sortedUsers)
    } catch (error) {
      console.error('Error fetching users:', error)
      setError('Failed to load users')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteUser = async (userId: string) => {
    confirm({
      title: 'Delete User',
      description: 'Are you sure you want to delete this user? This action cannot be undone.',
      type: 'delete',
      onConfirm: async () => {
        try {
          const userRef = doc(db, 'users', userId)
          await deleteDoc(userRef)
          // Refresh the users list
          fetchUsers()
          toast.success('User deleted successfully')
        } catch (err) {
          console.error('Failed to delete user:', err)
          toast.error('Failed to delete user')
        }
      }
    });
  }

  const handleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(users.map(user => user.id))
    }
  }

  const handleSelectUser = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const copySelectedEmails = () => {
    const selectedEmails = users
      .filter(user => selectedUsers.includes(user.id))
      .map(user => user.email)
      .join(', ')
    
    navigator.clipboard.writeText(selectedEmails)
    toast.success('Email addresses copied to clipboard')
  }

  // Filter functions for each tab
  const filteredSchools = schools.filter(school =>
    school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    school.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (school.danceStyles && Array.isArray(school.danceStyles) && school.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredEvents = events.filter(event =>
    (event.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (event.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (event.city?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (event.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (event.danceStyles && typeof event.danceStyles === 'string' && event.danceStyles.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (event.danceStyles && Array.isArray(event.danceStyles) && event.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredFestivals = festivals.filter(festival =>
    (festival.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (festival.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (festival.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (festival.danceStyles && typeof festival.danceStyles === 'string' && festival.danceStyles.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (festival.danceStyles && Array.isArray(festival.danceStyles) && festival.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredInstructors = instructors.filter(instructor =>
    (instructor.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (instructor.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (instructor.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (instructor.danceStyles && typeof instructor.danceStyles === 'string' && instructor.danceStyles.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (instructor.danceStyles && Array.isArray(instructor.danceStyles) && instructor.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredDJs = djs.filter(dj =>
    (dj.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (dj.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (dj.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (dj.danceStyles && Array.isArray(dj.danceStyles) && dj.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredCompetitions = competitions.filter(competition =>
    (competition.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (competition.organizer?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (competition.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (competition.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (competition.danceStyles && Array.isArray(competition.danceStyles) && competition.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredShops = shops.filter(shop =>
    (shop.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.contactName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.contactEmail?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.status?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (shop.danceStyles && Array.isArray(shop.danceStyles) && shop.danceStyles.some(style => (style?.toLowerCase() || '').includes(searchTerm.toLowerCase())))
  )

  const filteredAccommodations = accommodations.filter(accommodation =>
    (accommodation.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (accommodation.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (accommodation.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (accommodation.contactInfo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (accommodation.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  )

  const filteredMedia = mediaList.filter(media =>
    (media.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (media.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (media.state?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (media.emailLink?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  )

  const filteredUsers = users.filter(user =>
    (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (user.displayName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (user.name?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  )

  const tabs = [
    { id: 'schools', label: 'Schools' },
    { id: 'events', label: 'Events' },
    { id: 'festivals', label: 'Festivals' },
    { id: 'instructors', label: 'Instructors' },
    { id: 'djs', label: 'DJs' },
    { id: 'competitions', label: 'Competitions' },
    { id: 'shops', label: 'Shops' },
    { id: 'accommodations', label: 'Accommodations' },
    { id: 'media', label: 'Media' },
    { id: 'pending-items', label: 'Pending Items' },
    { id: 'submissions', label: 'Email Submissions' },
    { id: 'users', label: 'Community Users' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'featured-events', label: '🔥 Hot Events' },
    { id: 'school-analytics', label: '📊 School Clicks' },
    { id: 'instructor-analytics', label: '📊 Teacher Clicks' },
    { id: 'dj-analytics', label: '📊 DJ Clicks' },
    { id: 'media-analytics', label: '📊 Media Clicks' },
    { id: 'enquiries', label: '📩 Enquiries' },
  ]

  const EventCard = ({ event }: { event: Event }) => (
    <div className={`bg-white rounded-lg shadow overflow-hidden ${
      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
    }`}>
      {/* Image */}
      <div className={`relative ${
        layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
      }`}>
        <img
          src={event.imageUrl || '/placeholder-event.jpg'}
          alt={event.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-4 flex-1">
        <h3 className="text-xl font-semibold mb-2">{event.name}</h3>
        <div className="space-y-2">
          <p className="text-gray-600">
            <span className="font-medium">Date:</span> {event.eventDate}
          </p>
          <p className="text-gray-600">
            <span className="font-medium">Time:</span> {event.startTime} - {event.endTime}
          </p>
          <p className="text-gray-600">
            <span className="font-medium">Location:</span> {event.location}, {event.city}, {event.state}
          </p>
          {event.price && (
            <p className="text-gray-600">
              <span className="font-medium">Price:</span> {event.price}
            </p>
          )}
          {event.danceStyles && (
             <p className="text-gray-600">
               <span className="font-medium">Styles:</span> {event.danceStyles}
             </p>
          )}
          <p className="text-gray-600">
            <span className="font-medium">Status:</span>{' '}
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              event.published !== false
                ? 'bg-green-100 text-green-800' 
                : 'bg-gray-100 text-gray-800'
            }`}>
              {event.published !== false ? 'Published' : 'Draft'}
            </span>
          </p>
          <div className="flex gap-4 mt-1">
            {event.eventLink && <a href={event.eventLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">Event Link</a>}
            {event.ticketLink && <a href={event.ticketLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">Tickets</a>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex gap-2 flex-wrap">
          <button
            onClick={() => handleToggleEventPublished(event.id, event.published !== false)}
            className={`px-2.5 py-1 rounded text-sm font-medium ${
              event.published !== false
                ? 'bg-orange-500 text-white hover:bg-orange-600'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
          >
            {event.published !== false ? 'Unpublish' : 'Publish'}
          </button>
          <button
            onClick={() => router.push(`/admin/events/${event.id}/edit`)}
            className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDeleteEvent(event.id)}
            className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )

  const FestivalCard = ({ festival }: { festival: Festival }) => (
    <div className={`bg-white rounded-lg shadow overflow-hidden ${
      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
    }`}>
      {/* Image */}
      <div className={`relative ${
        layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
      }`}>
        <img
          src={festival.imageUrl || '/placeholder-festival.jpg'}
          alt={festival.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-4 flex-1">
        <h3 className="text-xl font-semibold mb-2">{festival.name}</h3>
        <div className="space-y-2">
          <p className="text-gray-600">
            <span className="font-medium">Dates:</span>{' '}
            {new Date(festival.startDate).toLocaleDateString()} - {new Date(festival.endDate).toLocaleDateString()}
          </p>
          <p className="text-gray-600">
            <span className="font-medium">Location:</span> {festival.location}
            {festival.country === 'Australia' ? `, ${festival.state}` : festival.state && festival.state !== 'N/A' ? `, ${festival.state}` : ''}
            {festival.country && festival.country !== 'Australia' && `, ${festival.country}`}
          </p>
          {festival.address && (
            <p className="text-gray-600">
              <span className="font-medium">Address:</span> {festival.address}
            </p>
          )}
          <p className="text-gray-600">
            <span className="font-medium">Price:</span> ${festival.price}
          </p>
          <p className="text-gray-600">
            <span className="font-medium">Styles:</span> {Array.isArray(festival.danceStyles) ? festival.danceStyles.join(', ') : festival.danceStyles}
          </p>
          {festival.description && (
            <p className="text-gray-600">
              <span className="font-medium">Description:</span> {festival.description.length > 100 ? `${festival.description.substring(0, 100)}...` : festival.description}
            </p>
          )}
          {festival.ambassadorCode && (
            <p className="text-gray-600">
              <span className="font-medium">Discount Code:</span> {festival.ambassadorCode}
            </p>
          )}
          {(festival.instagramLink || festival.facebookLink) && (
            <div className="flex gap-2">
              {festival.instagramLink && (
                <a href={festival.instagramLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">
                  Instagram
                </a>
              )}
              {festival.facebookLink && (
                <a href={festival.facebookLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">
                  Facebook
                </a>
              )}
            </div>
          )}
          <p className="text-gray-600">
            <span className="font-medium">Status:</span>{' '}
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              festival.status === 'approved'
                ? 'bg-green-100 text-green-800'
                : festival.status === 'rejected'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {festival.status === 'approved' ? 'Approved' : festival.status === 'rejected' ? 'Rejected' : 'Pending'}
            </span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex gap-2 flex-wrap">
          {festival.status === 'pending' && (
            <>
              <button
                onClick={() => handleApproveFestival(festival.id)}
                className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
              >
                Approve
              </button>
              <button
                onClick={() => handleRejectFestival(festival.id)}
                className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
              >
                Reject
              </button>
            </>
          )}
          <button
            onClick={() => handleTogglePublished(festival.id, festival.published)}
            className={`px-2.5 py-1 rounded text-sm font-medium ${
              festival.published
                ? 'bg-orange-500 text-white hover:bg-orange-600'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
          >
            {festival.published ? 'Unpublish' : 'Publish'}
          </button>
          <button
            onClick={() => router.push(`/admin/festivals/${festival.id}/edit`)}
            className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDeleteFestival(festival.id)}
            className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )

  const SchoolCard = ({ school }: { school: School }) => (
    <div className={`bg-white rounded-lg shadow overflow-hidden ${
      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
    }`}>
      {/* Image */}
      <div className={`relative ${
        layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
      }`}>
        <img
          src={school.imageUrl || '/placeholder-school.jpg'}
          alt={school.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-4 flex-1">
        <h3 className="text-xl font-semibold mb-2">{school.name}</h3>
        <div className="space-y-2">
          <p className="text-gray-600">
            <span className="font-medium">Location:</span> {school.location}, {school.state}
          </p>
          {school.website && (
            <p className="text-gray-600">
              <span className="font-medium">Website:</span> <a href={school.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{school.website}</a>
            </p>
          )}
          {school.danceStyles && school.danceStyles.length > 0 && (
            <p className="text-gray-600">
              <span className="font-medium">Styles:</span> {Array.isArray(school.danceStyles) ? school.danceStyles.join(', ') : school.danceStyles}
            </p>
          )}
          <p className="text-gray-600">
            <span className="font-medium">Status:</span>{' '}
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              school.status === 'approved'
                ? 'bg-green-100 text-green-800'
                : school.status === 'rejected'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {school.status === 'approved' ? 'Approved' : school.status === 'rejected' ? 'Rejected' : 'Pending'}
            </span>
          </p>
          <p className="text-gray-600">
            <span className="font-medium">👆 Clicks:</span>{' '}
            <span className="font-semibold text-indigo-700">{(school as any).clickCount ?? 0}</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex gap-2 flex-wrap">
          {school.status === 'pending' && (
            <>
              <button
                onClick={() => handleApproveSchool(school.id)}
                className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
              >
                Approve
              </button>
              <button
                onClick={() => handleRejectSchool(school.id)}
                className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
              >
                Reject
              </button>
            </>
          )}
          <button
            onClick={() => router.push(`/admin/schools/${school.id}/edit`)}
            className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDeleteSchool(school.id)}
            className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )

  const DJCard = ({ dj }: { dj: DJ }) => (
    <div className={`bg-white rounded-lg shadow overflow-hidden ${
      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
    }`}>
      {/* Image */}
      <div className={`relative ${
        layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
      }`}>
        <img
          src={dj.imageUrl || '/placeholder-dj.jpg'}
          alt={dj.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-4 flex-1">
        <h3 className="text-xl font-semibold mb-2">{dj.name}</h3>
        <div className="space-y-2">
          <p className="text-gray-600">
            <span className="font-medium">Location:</span> {dj.location}, {dj.state}
          </p>
          {dj.musicLink && (
            <p className="text-gray-600">
              <span className="font-medium">Music Link:</span> <a href={dj.musicLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{dj.musicLink}</a>
            </p>
          )}
          {dj.danceStyles && dj.danceStyles.length > 0 && (
            <p className="text-gray-600">
              <span className="font-medium">Styles:</span> {Array.isArray(dj.danceStyles) ? dj.danceStyles.join(', ') : dj.danceStyles}
            </p>
          )}
          {dj.comment && (
            <p className="text-gray-600">
              <span className="font-medium">Comment:</span> {dj.comment}
            </p>
          )}
          <p className="text-gray-600">
            <span className="font-medium">Status:</span>{' '}
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              dj.status === 'approved'
                ? 'bg-green-100 text-green-800'
                : dj.status === 'rejected'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {dj.status === 'approved' ? 'Approved' : dj.status === 'rejected' ? 'Rejected' : 'Pending'}
            </span>
          </p>
          {dj.email && (
            <p className="text-gray-600">
              <span className="font-medium">Email:</span> <a href={`mailto:${dj.email}`} className="text-blue-600 hover:underline">{dj.email}</a>
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex gap-2 flex-wrap">
          {dj.status === 'pending' && (
            <>
              <button
                onClick={() => handleApproveDJ(dj.id)}
                className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
              >
                Approve
              </button>
              <button
                onClick={() => handleRejectDJ(dj.id)}
                className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
              >
                Reject
              </button>
            </>
          )}
          <button
            onClick={() => router.push(`/admin/djs/${dj.id}/edit`)}
            className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDeleteDJ(dj.id)}
            className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    setIsChangingPassword(true)
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to change password')
      }

      toast.success('Password changed successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      console.error('Error changing password:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  if (error) return <div className="p-4 text-red-500">Error: {error}</div>
  if (isLoading) return <div className="p-4">Loading...</div>

  function SchoolAnalyticsTab({ schools }: { schools: any[] }) {
    const sorted = [...schools].sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0))
    const total = sorted.reduce((sum, s) => sum + (s.clickCount ?? 0), 0)

    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">School Click Analytics</h2>
          <span className="text-sm text-gray-500">{sorted.length} schools · {total} total clicks</span>
        </div>
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">#</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">School</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Location</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Clicks</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map((school, i) => {
                const clicks = school.clickCount ?? 0
                const pct = total > 0 ? Math.round((clicks / total) * 100) : 0
                const updatedAt = school.updatedAt
                  ? new Date(school.updatedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                  : '—'
                return (
                  <tr key={school.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-mono">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {school.imageUrl && (
                          <img src={school.imageUrl} alt={school.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />
                        )}
                        <div>
                          <p className="font-medium text-gray-800">{school.name}</p>
                          <p className="text-xs text-gray-400">{school.state}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{school.location}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-bold ${clicks > 0 ? 'text-indigo-700' : 'text-gray-300'}`}>{clicks}</span>
                        {total > 0 && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-400">{pct}%</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{updatedAt}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  function InstructorAnalyticsTab({ instructors }: { instructors: any[] }) {
    const sorted = [...instructors].sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0))
    const total = sorted.reduce((sum, s) => sum + (s.clickCount ?? 0), 0)
    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Teacher Click Analytics</h2>
          <span className="text-sm text-gray-500">{sorted.length} teachers · {total} total clicks</span>
        </div>
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">#</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Teacher</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Location</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map((item, i) => {
                const clicks = item.clickCount ?? 0
                const pct = total > 0 ? Math.round((clicks / total) * 100) : 0
                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-mono">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />}
                        <p className="font-medium text-gray-800">{item.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{item.location || item.city || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-bold ${clicks > 0 ? 'text-indigo-700' : 'text-gray-300'}`}>{clicks}</span>
                        {total > 0 && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-400">{pct}%</span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  function DJAnalyticsTab({ djs }: { djs: any[] }) {
    const sorted = [...djs].sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0))
    const total = sorted.reduce((sum, s) => sum + (s.clickCount ?? 0), 0)
    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">DJ Click Analytics</h2>
          <span className="text-sm text-gray-500">{sorted.length} DJs · {total} total clicks</span>
        </div>
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">#</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">DJ</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Location</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map((item, i) => {
                const clicks = item.clickCount ?? 0
                const pct = total > 0 ? Math.round((clicks / total) * 100) : 0
                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-mono">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />}
                        <p className="font-medium text-gray-800">{item.name}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{item.location || item.city || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-bold ${clicks > 0 ? 'text-indigo-700' : 'text-gray-300'}`}>{clicks}</span>
                        {total > 0 && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-400">{pct}%</span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  function MediaAnalyticsTab({ mediaItems }: { mediaItems: any[] }) {
    const sorted = [...mediaItems].sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0))
    const total = sorted.reduce((sum, s) => sum + (s.clickCount ?? 0), 0)
    return (
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Media Click Analytics</h2>
          <span className="text-sm text-gray-500">{sorted.length} items · {total} total clicks</span>
        </div>
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">#</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Media</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map((item, i) => {
                const clicks = item.clickCount ?? 0
                const pct = total > 0 ? Math.round((clicks / total) * 100) : 0
                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-400 font-mono">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />}
                        <p className="font-medium text-gray-800">{item.name || item.title || '—'}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 capitalize">{item.type || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-bold ${clicks > 0 ? 'text-indigo-700' : 'text-gray-300'}`}>{clicks}</span>
                        {total > 0 && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-400">{pct}%</span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  function EnquiriesTab() {
    const [enquiries, setEnquiries] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState<'all' | 'instructor' | 'dj' | 'media'>('all')

    useEffect(() => {
      fetch('/api/enquiries', { credentials: 'include' })
        .then(r => r.json())
        .then(data => { setEnquiries(Array.isArray(data) ? data : []); setLoading(false) })
        .catch(() => setLoading(false))
    }, [])

    const filtered = filter === 'all' ? enquiries : enquiries.filter(e => e.entityType === filter)

    const typeLabel: Record<string, string> = {
      instructor: '💃 Instructor',
      dj: '🎧 DJ',
      media: '📸 Media',
    }

    return (
      <div>
        <div className="flex flex-wrap justify-between items-center mb-4 gap-3">
          <h2 className="text-xl font-semibold">Booking Enquiries</h2>
          <div className="flex gap-2">
            {(['all', 'instructor', 'dj', 'media'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f === 'all' ? 'All' : typeLabel[f]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-gray-500 text-sm p-4">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl p-8 shadow-sm text-center text-gray-400">No enquiries yet.</div>
        ) : (
          <div className="space-y-3">
            {filtered.map(enq => (
              <div key={enq.id} className="bg-white rounded-xl shadow-sm p-5">
                <div className="flex flex-wrap justify-between gap-2 mb-2">
                  <div>
                    <span className="text-xs font-medium text-gray-500 mr-2">{typeLabel[enq.entityType] ?? enq.entityType}</span>
                    <span className="font-semibold text-gray-800">{enq.entityName}</span>
                  </div>
                  <span className="text-xs text-gray-400">{new Date(enq.createdAt).toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm mb-3">
                  <div><span className="text-gray-500">From:</span> <span className="font-medium">{enq.name}</span></div>
                  <div><span className="text-gray-500">Email:</span> <a href={`mailto:${enq.email}`} className="text-indigo-600 hover:underline">{enq.email}</a></div>
                  {enq.phone && <div><span className="text-gray-500">Phone:</span> {enq.phone}</div>}
                  {enq.eventType && <div><span className="text-gray-500">Event type:</span> {enq.eventType}</div>}
                  {enq.eventDate && <div><span className="text-gray-500">Date:</span> {enq.eventDate}</div>}
                </div>
                <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm text-gray-700 whitespace-pre-line">{enq.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  function FeaturedEventsTab() {
    const [calEvents, setCalEvents] = useState<{ id: string; title: string; start: string; imageUrl?: string }[]>([])
    const [featuredIds, setFeaturedIds] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(true)

    useEffect(() => {
      Promise.all([
        fetch('/api/calendar/upcoming').then(r => r.json()).catch(() => []),
        fetch('/api/featured-events', { credentials: 'include' }).then(r => r.json()).catch(() => []),
      ]).then(([events, ids]) => {
        setCalEvents(Array.isArray(events) ? events.slice(0, 50) : [])
        setFeaturedIds(new Set(Array.isArray(ids) ? ids : []))
        setLoading(false)
      })
    }, [])

    async function toggle(eventId: string) {
      const nowHot = !featuredIds.has(eventId)
      setFeaturedIds(prev => {
        const next = new Set(prev)
        nowHot ? next.add(eventId) : next.delete(eventId)
        return next
      })
      await fetch('/api/featured-events', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, hot: nowHot }),
      }).catch(() => {
        setFeaturedIds(prev => {
          const next = new Set(prev)
          nowHot ? next.delete(eventId) : next.add(eventId)
          return next
        })
      })
    }

    if (loading) return <div className="p-6 text-gray-500">Loading events...</div>
    if (!calEvents.length) return <div className="p-6 text-gray-500">No upcoming events found.</div>

    return (
      <div className="p-4 max-w-2xl">
        <p className="text-sm text-gray-500 mb-4">Toggle 🔥 to promote an event. It shows a Hot badge on the events page and homepage for all visitors.</p>
        <div className="space-y-2">
          {calEvents.map(ev => (
            <div key={ev.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-sm">
              {ev.imageUrl && <img src={ev.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-amber-900 truncate">{ev.title}</p>
                <p className="text-xs text-gray-400">{ev.start ? new Date(ev.start).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : ''}</p>
              </div>
              <button
                onClick={() => toggle(ev.id)}
                className={`flex-shrink-0 rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${featuredIds.has(ev.id) ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-orange-100 hover:text-orange-500'}`}
              >
                🔥 {featuredIds.has(ev.id) ? 'Hot' : 'Off'}
              </button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <Button onClick={handleSyncCalendar} disabled={isSyncing} variant="outline" size="sm">
            <Calendar className="h-4 w-4 mr-2" />
            {isSyncing ? 'Syncing…' : 'Sync Calendar'}
          </Button>
        </div>
        
        {/* Mobile-friendly tab navigation */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex flex-wrap gap-2 sm:gap-8" aria-label="Tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  whitespace-nowrap py-2 sm:py-4 px-2 sm:px-1 border-b-2 font-medium text-sm
                  ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Mobile-friendly search and layout controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search input for all tabs */}
        <div className="w-full sm:flex-1 sm:mr-4">
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-2 border rounded"
          />
        </div>

        <div className="flex items-center gap-2 bg-gray-100 p-2 rounded-lg w-full sm:w-auto justify-center sm:justify-end">
          <button
            onClick={() => setLayout('grid')}
            className={`p-2 rounded flex-1 sm:flex-none ${
              layout === 'grid' 
                ? 'bg-white shadow-sm' 
                : 'hover:bg-gray-200'
            }`}
            aria-label="Grid view"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            onClick={() => setLayout('list')}
            className={`p-2 rounded flex-1 sm:flex-none ${
              layout === 'list' 
                ? 'bg-white shadow-sm' 
                : 'hover:bg-gray-200'
            }`}
            aria-label="List view"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-4">
        {activeTab === 'schools' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Schools Management</h2>
              <div className="text-sm text-gray-600">
                {searchTerm ? `${filteredSchools.length} of ${schools.length} schools` : `${schools.length} total schools`}
              </div>
            </div>
            {isLoading ? (
              <div className="text-center py-8">Loading schools...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredSchools.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No schools found matching "${searchTerm}".` : 'No schools found. Click "Add New School" to create one.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' 
                  : 'flex flex-col gap-4'
                }
              `}>
                {filteredSchools.map((school) => (
                  <SchoolCard key={school.id} school={school} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'events' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Events Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredEvents.length} of ${events.length} events` : `${events.length} total events`}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (!window.confirm('Import all calendar-only events into Firestore? This will create new event entries for events found in Google Calendar but not yet in the database.')) return
                    try {
                      const res = await fetch('/api/admin/import-calendar-events', { method: 'POST' })
                      const data = await res.json()
                      if (res.ok) {
                        window.alert(`✅ ${data.message}\n\n${data.events?.join('\n') || ''}`)
                        window.location.reload()
                      } else {
                        window.alert(`❌ Error: ${data.error}`)
                      }
                    } catch (e) {
                      window.alert('❌ Import failed')
                    }
                  }}
                  className="bg-green-500 text-white px-3 py-1.5 rounded hover:bg-green-600 text-sm"
                >
                  Import from Calendar
                </button>
                <button
                  onClick={async () => {
                    if (!window.confirm('Scrape Eventbrite, TryBooking + Humanitix for new bachata events in Australia and add them to Google Calendar?')) return
                    const btn = document.activeElement as HTMLButtonElement
                    if (btn) btn.disabled = true
                    try {
                      const res = await fetch('/api/cron/scrape-events')
                      const data = await res.json()
                      if (res.ok) {
                        window.alert(
                          `✅ ${data.message}\n\n` +
                          `Sources: Eventbrite (${data.sources?.eventbrite ?? 0}), TryBooking (${data.sources?.trybooking ?? 0}), Humanitix (${data.sources?.humanitix ?? 0})\n\n` +
                          `Events added: ${data.addedEvents ?? 0} | Festivals added: ${data.addedFestivals ?? 0}\n\n` +
                          (data.newEvents?.length ? `New events:\n${data.newEvents.join('\n')}\n\n` : '') +
                          (data.newFestivals?.length ? `New festivals:\n${data.newFestivals.join('\n')}` : '') +
                          (!data.newEvents?.length && !data.newFestivals?.length ? 'No new events found.' : '')
                        )
                        if (data.added > 0) fetchDbEvents()
                      } else {
                        window.alert(`❌ Error: ${data.error}`)
                      }
                    } catch (e) {
                      window.alert('❌ Scrape failed')
                    } finally {
                      if (btn) btn.disabled = false
                    }
                  }}
                  className="bg-purple-500 text-white px-3 py-1.5 rounded hover:bg-purple-600 text-sm disabled:opacity-50"
                >
                  Sync Eventbrite / TryBooking / Humanitix
                </button>
                <button
                  onClick={() => router.push('/admin/events/new')}
                  className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
                >
                  Add New Event
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading events...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No events found matching "${searchTerm}".` : 'No events found. Click "Add New Event" to create one.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
                  : 'flex flex-col gap-4'
                }
              `}>
                {filteredEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'festivals' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Festivals Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredFestivals.length} of ${festivals.length} festivals` : `${festivals.length} total festivals`}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    const btn = document.activeElement as HTMLButtonElement
                    if (btn) btn.disabled = true
                    try {
                      const res = await fetch('/api/admin/unpublish-past-festivals', { method: 'POST' })
                      const data = await res.json()
                      if (res.ok) {
                        window.alert(
                          data.unpublished > 0
                            ? `✅ Unpublished ${data.unpublished} past festival(s):\n${data.names.join('\n')}`
                            : '✅ No past festivals to unpublish.'
                        )
                        if (data.unpublished > 0) fetchFestivals()
                      } else {
                        window.alert(`❌ Error: ${data.error}`)
                      }
                    } catch {
                      window.alert('❌ Request failed')
                    } finally {
                      if (btn) btn.disabled = false
                    }
                  }}
                  className="bg-orange-500 text-white px-3 py-1.5 rounded hover:bg-orange-600 text-sm disabled:opacity-50"
                >
                  Unpublish Past Festivals
                </button>
                <button
                  onClick={() => router.push('/admin/festivals/new')}
                  className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
                >
                  Add New Festival
                </button>
                <button
                  onClick={() => router.push('/admin/festivals/import')}
                  className="bg-purple-500 text-white px-3 py-1.5 rounded hover:bg-purple-600 text-sm flex items-center gap-1"
                >
                  🌍 Import from URL
                </button>
                <button
                  onClick={() => router.push('/admin/festivals/browse')}
                  className="bg-indigo-600 text-white px-3 py-1.5 rounded hover:bg-indigo-700 text-sm flex items-center gap-1"
                >
                  🗺️ Browse BachataWorld
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading festivals...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredFestivals.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No festivals found matching "${searchTerm}".` : 'No festivals found. Click "Add New Festival" to create one.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto' 
                  : 'flex flex-col gap-4'
                }
              `} style={layout === 'grid' ? { gridAutoFlow: 'dense' } : {}}>
                {filteredFestivals.map((festival) => (
                  <FestivalCard key={festival.id} festival={festival} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'instructors' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Instructors Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredInstructors.length} of ${instructors.length} instructors` : `${instructors.length} total instructors`}
                </div>
              </div>
              <button
                onClick={() => router.push('/admin/instructors/new')}
                className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
              >
                Add New Instructor
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading instructors...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredInstructors.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No instructors found matching "${searchTerm}".` : 'No instructors found. Click "Add New Instructor" to create one.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto' 
                  : 'flex flex-col gap-4'
                }
              `} style={layout === 'grid' ? { gridAutoFlow: 'dense' } : {}}>
                {filteredInstructors.map((instructor) => (
                  <div
                    key={instructor.id}
                    className={`bg-white rounded-lg shadow overflow-hidden ${
                      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
                    }`}
                  >
                    {/* Image */}
                    <div className={`relative ${
                      layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
                    }`}>
                      <img
                        src={instructor.imageUrl || '/placeholder-instructor.jpg'}
                        alt={instructor.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Content */}
                    <div className="p-4 flex-1">
                      <h3 className="text-xl font-semibold mb-2">{instructor.name}</h3>
                      <div className="space-y-2">
                        <p className="text-gray-600">
                          <span className="font-medium">Location:</span> {instructor.location}, {instructor.state}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Dance Styles:</span> {Array.isArray(instructor.danceStyles) ? instructor.danceStyles.join(', ') : instructor.danceStyles}
                        </p>
                        {instructor.comment && (
                          <p className="text-gray-600">
                            <span className="font-medium">Comment:</span> {instructor.comment}
                          </p>
                        )}
                        {instructor.privatePricePerHour && (
                          <p className="text-gray-600">
                            <span className="font-medium">Price per Hour:</span> {instructor.privatePricePerHour}
                          </p>
                        )}

                        {/* Social Links */}
                        <div className="flex gap-4 mt-2">
                          {instructor.instagramLink && (
                            <a
                              href={instructor.instagramLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-pink-600 hover:text-pink-700"
                            >
                              Instagram
                            </a>
                          )}
                          {instructor.facebookLink && (
                            <a
                              href={instructor.facebookLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              Facebook
                            </a>
                          )}
                          {instructor.emailLink && (
                            <a
                              href={`mailto:${instructor.emailLink}`}
                              className="text-gray-600 hover:text-gray-700"
                            >
                              Email
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Status Badge */}
                      {instructor.status && (
                        <div className="mt-2">
                          <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                            instructor.status === 'approved' 
                              ? 'bg-green-100 text-green-800' 
                              : instructor.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {instructor.status.charAt(0).toUpperCase() + instructor.status.slice(1)}
                          </span>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="mt-4 flex gap-2 flex-wrap">
                        {instructor.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApproveInstructor(instructor.id)}
                              className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectInstructor(instructor.id)}
                              className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => router.push(`/admin/instructors/${instructor.id}/edit`)}
                          className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteInstructor(instructor.id)}
                          className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'djs' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">DJs Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredDJs.length} of ${djs.length} DJs` : `${djs.length} total DJs`}
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={djStatusFilter}
                  onChange={(e) => setDJStatusFilter(e.target.value)}
                  className="px-3 py-1.5 border rounded text-sm"
                >
                  <option value="all">All DJs</option>
                  <option value="pending">Pending Only</option>
                  <option value="approved">Approved Only</option>
                  <option value="rejected">Rejected Only</option>
                </select>
                <button
                  onClick={() => router.push('/admin/djs/new')}
                  className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
                >
                  Add New DJ
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading DJs...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredDJs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No DJs found matching "${searchTerm}".` : 'No DJs found. Click "Add New DJ" to create one.'}
              </div>
            ) : filteredDJs.filter(dj => {
                if (djStatusFilter === 'all') return true
                return dj.status === djStatusFilter
              }).length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No {djStatusFilter === 'all' ? '' : djStatusFilter} DJs found.
                {djStatusFilter === 'pending' && ' All DJs have been processed.'}
                {djStatusFilter === 'approved' && ' No DJs have been approved yet.'}
                {djStatusFilter === 'rejected' && ' No DJs have been rejected.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto' 
                  : 'flex flex-col gap-4'
                }
              `} style={layout === 'grid' ? { gridAutoFlow: 'dense' } : {}}>
                {filteredDJs
                  .filter(dj => {
                    if (djStatusFilter === 'all') return true
                    return dj.status === djStatusFilter
                  })
                  .map((dj) => (
                  <DJCard key={dj.id} dj={dj} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'competitions' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Competitions Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredCompetitions.length} of ${competitions.length} competitions` : `${competitions.length} total competitions`}
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={competitionStatusFilter}
                  onChange={(e) => setCompetitionStatusFilter(e.target.value)}
                  className="px-3 py-1.5 border rounded text-sm"
                >
                  <option value="all">All Competitions</option>
                  <option value="pending">Pending Only</option>
                  <option value="approved">Approved Only</option>
                  <option value="rejected">Rejected Only</option>
                </select>
                <button
                  onClick={() => router.push('/admin/competitions/new')}
                  className="bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 text-sm"
                >
                  Add New Competition
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading competitions...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredCompetitions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No competitions found matching "${searchTerm}".` : 'No competitions found. Click "Add New Competition" to create one.'}
              </div>
            ) : filteredCompetitions.filter(competition => {
                if (competitionStatusFilter === 'all') return true
                return competition.status === competitionStatusFilter
              }).length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No {competitionStatusFilter === 'all' ? '' : competitionStatusFilter} competitions found.
                {competitionStatusFilter === 'pending' && ' All competitions have been processed.'}
                {competitionStatusFilter === 'approved' && ' No competitions have been approved yet.'}
                {competitionStatusFilter === 'rejected' && ' No competitions have been rejected.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCompetitions
                  .filter(competition => {
                    if (competitionStatusFilter === 'all') return true
                    return competition.status === competitionStatusFilter
                  })
                  .map((competition) => (
                  <div
                    key={competition.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden"
                  >
                    <div className="relative h-48">
                      <img
                        src={competition.imageUrl || '/placeholder.svg'}
                        alt={competition.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold mb-2">{competition.name}</h3>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          {new Date(competition.startDate).toLocaleDateString()} - {new Date(competition.endDate).toLocaleDateString()}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2" />
                          {competition.location}, {competition.state}
                        </div>
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-2" />
                          {competition.organizer}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(competition.categories || []).map((category) => (
                            <span
                              key={category}
                              className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs"
                            >
                              {category}
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(competition.level || []).map((level) => (
                            <span
                              key={level}
                              className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs"
                            >
                              {level}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            competition.status === 'approved' ? 'bg-green-100 text-green-800' :
                            competition.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            competition.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {competition.status || 'pending'}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-4 flex gap-2 flex-wrap">
                        {competition.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApproveCompetition(competition.id)}
                              className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectCompetition(competition.id)}
                              className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => router.push(`/admin/competitions/${competition.id}/edit`)}
                          className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteCompetition(competition.id)}
                          className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'shops' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Shops Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredShops.length} of ${shops.length} shops` : `${shops.length} total shops`}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => fetchShops()}
                  className="bg-gray-500 text-white px-3 py-1.5 rounded hover:bg-gray-600 text-sm"
                  title="Refresh shops list"
                >
                  🔄 Refresh
                </button>
                <select
                  value={shopStatusFilter}
                  onChange={(e) => setShopStatusFilter(e.target.value)}
                  className="px-3 py-1.5 border rounded text-sm"
                >
                  <option value="all">All Shops</option>
                  <option value="pending">Pending Only</option>
                  <option value="approved">Approved Only</option>
                  <option value="rejected">Rejected Only</option>
                </select>
                <button
                  onClick={() => router.push('/admin/shops/new')}
                  className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
                >
                  Add New Shop
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading shops...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredShops.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No shops found matching "${searchTerm}".` : 'No shops found. Click "Add New Shop" to create one.'}
              </div>
            ) : filteredShops.filter(shop => {
                if (shopStatusFilter === 'all') return true
                return shop.status === shopStatusFilter
              }).length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No {shopStatusFilter === 'all' ? '' : shopStatusFilter} shops found.
                {shopStatusFilter === 'pending' && ' All shops have been processed.'}
                {shopStatusFilter === 'approved' && ' No shops have been approved yet.'}
                {shopStatusFilter === 'rejected' && ' No shops have been rejected.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
                  : 'flex flex-col gap-4'
                }
              `}>
                {filteredShops
                  .filter(shop => {
                    if (shopStatusFilter === 'all') return true
                    // Treat shops without status as pending
                    const shopStatus = shop.status || 'pending'
                    return shopStatus === shopStatusFilter
                  })
                  .map((shop) => (
                    <div
                      key={shop.id}
                      className={`bg-white rounded-lg shadow overflow-hidden ${
                        layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
                      }`}
                    >
                      {/* Image */}
                      <div className={`relative ${
                        layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
                      }`}>
                        <img
                          src={shop.imageUrl || '/placeholder-shop.jpg'}
                          alt={shop.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Content */}
                      <div className="p-4 flex-1">
                        <h3 className="text-xl font-semibold mb-2">{shop.name}</h3>
                        <div className="space-y-2">
                          <p className="text-gray-600">
                            <span className="font-medium">Location:</span> {shop.location}, {shop.state}
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Address:</span> {shop.address}
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Price:</span> {shop.price}
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Condition:</span> {shop.condition}
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Status:</span> 
                            <span className={`ml-1 px-2 py-1 rounded text-xs font-medium ${
                              (shop.status || 'pending') === 'approved' ? 'bg-green-100 text-green-800' :
                              (shop.status || 'pending') === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {shop.status || 'pending'}
                            </span>
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Contact:</span> {shop.contactName} ({shop.contactEmail})
                          </p>
                          {shop.comment && (
                            <p className="text-gray-600">
                              <span className="font-medium">Comment:</span> {shop.comment}
                            </p>
                          )}

                          {/* Links */}
                          <div className="flex gap-4 mt-2">
                            {shop.website && (
                              <a
                                href={shop.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                Website
                              </a>
                            )}
                            {shop.instagramUrl && (
                              <a
                                href={shop.instagramUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                Instagram
                              </a>
                            )}
                            {shop.facebookUrl && (
                              <a
                                href={shop.facebookUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                Facebook
                              </a>
                            )}
                            {shop.googleMapLink && (
                              <a
                                href={shop.googleMapLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-700"
                              >
                                Map
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-4 flex gap-2 flex-wrap">
                          <button
                            onClick={() => router.push(`/admin/shops/${shop.id}/edit`)}
                            className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteShop(shop.id)}
                            className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                          >
                            Delete
                          </button>
                          {(shop.status === 'pending' || !shop.status) && (
                            <>
                              <button
                                onClick={() => handleApproveShop(shop.id)}
                                className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleRejectShop(shop.id)}
                                className="bg-orange-500 text-white px-2.5 py-1 rounded hover:bg-orange-600 text-sm"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {shop.status === 'rejected' && (
                            <button
                              onClick={() => handleApproveShop(shop.id)}
                              className="bg-green-500 text-white px-2.5 py-1 rounded hover:bg-green-600 text-sm"
                            >
                              Re-approve
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'accommodations' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold">Accommodations Management</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredAccommodations.length} of ${accommodations.length} accommodations` : `${accommodations.length} total accommodations`}
                </div>
              </div>
              <button
                onClick={() => router.push('/admin/accommodations/new')}
                className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
              >
                Add New Accommodation
              </button>
            </div>
            {isLoading ? (
              <div className="text-center py-8">Loading accommodations...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredAccommodations.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No accommodations found matching "${searchTerm}".` : 'No accommodations found. Click "Add New Accommodation" to create one.'}
              </div>
            ) : (
              <div className={`
                ${layout === 'grid' 
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
                  : 'flex flex-col gap-4'
                }
              `}>
                {filteredAccommodations.map((accommodation) => (
                  <div
                    key={accommodation.id}
                    className={`bg-white rounded-lg shadow overflow-hidden ${
                      layout === 'grid' ? 'flex flex-col' : 'flex flex-row'
                    }`}
                  >
                    {/* Image */}
                    <div className={`relative ${
                      layout === 'grid' ? 'w-full h-48' : 'w-32 h-32 flex-shrink-0'
                    }`}>
                      <img
                        src={accommodation.imageUrl || '/placeholder-accommodation.jpg'}
                        alt={accommodation.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Content */}
                    <div className="p-4 flex-1">
                      <h3 className="text-xl font-semibold mb-2">{accommodation.name}</h3>
                      <div className="space-y-2">
                        <p className="text-gray-600">
                          <span className="font-medium">Location:</span> {accommodation.location}, {accommodation.state}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Address:</span> {accommodation.address}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Price:</span> {accommodation.price}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Rooms:</span> {accommodation.rooms}
                        </p>
                        <p className="text-gray-600">
                          <span className="font-medium">Capacity:</span> {accommodation.capacity}
                        </p>
                        {accommodation.comment && (
                          <p className="text-gray-600">
                            <span className="font-medium">Comment:</span> {accommodation.comment}
                          </p>
                        )}

                        {/* Contact Info */}
                        <div className="space-y-1">
                          <p className="text-gray-600">
                            <span className="font-medium">Contact:</span> {accommodation.contactInfo}
                          </p>
                          <p className="text-gray-600">
                            <span className="font-medium">Email:</span> {accommodation.email}
                          </p>
                          {accommodation.website && (
                            <a
                              href={accommodation.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              Website
                            </a>
                          )}
                        </div>
      </div>

                      {/* Action Buttons */}
                      <div className="mt-4 flex gap-2">
                        <button
                          onClick={() => router.push(`/admin/accommodations/${accommodation.id}/edit`)}
                          className="bg-yellow-500 text-white px-2.5 py-1 rounded hover:bg-yellow-600 text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(accommodation.id)}
                          className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'media' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold">Media</h2>
                <div className="text-sm text-gray-600">
                  {searchTerm ? `${filteredMedia.length} of ${mediaList.length} media items` : `${mediaList.length} total media items`}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={addTestMedia}
                  className="bg-green-500 text-white px-3 py-1.5 rounded hover:bg-green-600 text-sm"
                >
                  Add Test Media
                </button>
                <button
                  onClick={() => router.push('/admin/media/new')}
                  className="bg-primary text-white px-3 py-1.5 rounded hover:bg-primary/90 text-sm"
                >
                  Add New Media
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : error ? (
              <div className="text-red-500 text-center">{error}</div>
            ) : filteredMedia.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                {searchTerm ? `No media found matching "${searchTerm}".` : 'No media found. Add your first media entry!'}
              </div>
            ) : (
              <div className={`grid ${
                layout === 'grid' 
                  ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
                  : 'grid-cols-1 gap-4'
              }`}>
                {filteredMedia.map((media) => (
                  <MediaCard
                    key={media.id}
                    media={media}
                    layout={layout}
                    onDelete={handleDeleteMedia}
                    onApprove={handleApproveMedia}
                    onReject={handleRejectMedia}
                    isAdmin={true}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pending-items' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Pending Items Review</h2>
              <button
                onClick={() => router.push('/admin/pending-items')}
                className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
              >
                View All Pending Items
              </button>
            </div>
            <div className="text-center py-8 text-gray-500">
              Click "View All Pending Items" to review and approve/reject submitted shop items.
            </div>
          </div>
        )}

        {activeTab === 'submissions' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Email Submissions</h2>
              <button
                onClick={() => router.push('/admin/submissions')}
                className="bg-blue-500 text-white px-3 py-1.5 rounded hover:bg-blue-600 text-sm"
              >
                View All Submissions
              </button>
            </div>
            <div className="text-center py-8 text-gray-500">
              Click "View All Submissions" to review and manage email submissions.
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <div>
                  <h2 className="text-xl font-semibold">Community Users</h2>
                  <div className="text-sm text-gray-600">
                    {searchTerm ? `${filteredUsers.length} of ${users.length} users` : `${users.length} total users`}
                  </div>
                </div>
              </div>
              {selectedUsers.length > 0 && (
                <button
                  onClick={copySelectedEmails}
                  className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 text-sm"
                >
                  Copy {selectedUsers.length} Email{selectedUsers.length !== 1 ? 's' : ''}
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="text-center py-8">Loading users...</div>
            ) : error ? (
              <div className="text-red-500 text-center py-8">{error}</div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm ? `No users found matching "${searchTerm}".` : 'No users found in the community.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedUsers.length === filteredUsers.length}
                          onChange={handleSelectAll}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined Date
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedUsers.includes(user.id)}
                            onChange={() => handleSelectUser(user.id)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {user.displayName || user.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 
                           user.subscribedAt ? new Date(user.subscribedAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              className="bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600 text-sm"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {activeTab === 'notifications' && (
          <NotificationsTab />
        )}

        {activeTab === 'featured-events' && (
          <FeaturedEventsTab />
        )}

        {activeTab === 'school-analytics' && (
          <SchoolAnalyticsTab schools={schools} />
        )}

        {activeTab === 'instructor-analytics' && (
          <InstructorAnalyticsTab instructors={instructors} />
        )}

        {activeTab === 'dj-analytics' && (
          <DJAnalyticsTab djs={djs} />
        )}

        {activeTab === 'media-analytics' && (
          <MediaAnalyticsTab mediaItems={mediaList} />
        )}

        {activeTab === 'enquiries' && (
          <EnquiriesTab />
        )}
      </div>

      {/* Mobile-friendly floating action button */}
      <div className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8">
        <button
          onClick={() => {
            switch(activeTab) {
              case 'schools':
                router.push('/admin/schools/new')
                break
              case 'events':
                router.push('/admin/events/new')
                break
              case 'festivals':
                router.push('/admin/festivals/new')
                break
              case 'instructors':
                router.push('/admin/instructors/new')
                break
              case 'djs':
                router.push('/admin/djs/new')
                break
              case 'competitions':
                router.push('/admin/competitions/new')
                break
              case 'shops':
                router.push('/admin/shops/new')
                break
              case 'accommodations':
                router.push('/admin/accommodations/new')
                break
              case 'media':
                router.push('/admin/media/new')
                break
              case 'pending-items':
                router.push('/admin/pending-items')
                break
              case 'submissions':
                router.push('/admin/submissions')
                break
              case 'users':
                router.push('/admin/users/new')
                break
            }
          }}
          className="bg-blue-500 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-full shadow-lg hover:bg-blue-600 flex items-center gap-2 text-sm sm:text-base"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="hidden sm:inline">Add New {activeTab.slice(0, -1)}</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      <div className="mt-8 p-6 bg-white rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
              Current Password
            </label>
            <div className="relative mt-1">
              <input
                type={showCurrentPassword ? "text" : "password"}
                id="currentPassword"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-500"
              >
                {showCurrentPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
              New Password
            </label>
            <div className="relative mt-1">
              <input
                type={showNewPassword ? "text" : "password"}
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-500"
              >
                {showNewPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
              Confirm New Password
            </label>
            <div className="relative mt-1">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-500"
              >
                {showConfirmPassword ? (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={isChangingPassword}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
          >
            {isChangingPassword ? 'Changing Password...' : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Modern Confirmation Dialog */}
      {config && (
        <ConfirmationDialog
          isOpen={isOpen}
          onClose={close}
          onConfirm={config.onConfirm}
          title={config.title}
          description={config.description}
          type={config.type}
          confirmText={config.confirmText}
          cancelText={config.cancelText}
        />
      )}
    </div>
  )
}

function NotificationsTab() {
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null)
  const [title, setTitle] = useState('🎶 Bachata Hub')
  const [body, setBody] = useState('')
  const [url, setUrl] = useState('/events')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ sent: number; stale: number } | null>(null)

  useEffect(() => {
    fetch('/api/push/subscribers')
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setSubscriberCount(data.count) })
      .catch(() => {})
  }, [])

  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    setResult(null)
    try {
      const res = await fetch('/api/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, url }),
      })
      const data = await res.json()
      if (res.ok) setResult(data)
      else toast.error(data.error ?? 'Failed to send')
    } catch {
      toast.error('Failed to send notification')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="max-w-xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Push Notifications</h2>
        <span className="text-sm text-gray-500">
          {subscriberCount === null ? 'Loading…' : `${subscriberCount} subscriber${subscriberCount !== 1 ? 's' : ''}`}
        </span>
      </div>

      <form onSubmit={sendNotification} className="space-y-4 bg-gray-50 p-5 rounded-lg border">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            required
            rows={3}
            placeholder="e.g. Salsa Social tonight at 8pm — come dance with us!"
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Link (optional)</label>
          <input
            type="text"
            value={url}
            onChange={e => setUrl(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="w-full bg-blue-500 text-white py-2 rounded-md text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? 'Sending…' : 'Send Notification'}
        </button>
        {result && (
          <p className="text-sm text-green-600 text-center">
            Sent to {result.sent} subscriber{result.sent !== 1 ? 's' : ''}
            {result.stale > 0 ? ` (${result.stale} expired removed)` : ''}
          </p>
        )}
      </form>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8">Loading dashboard...</div>}>
      <AdminDashboardContent />
    </Suspense>
  )
} 