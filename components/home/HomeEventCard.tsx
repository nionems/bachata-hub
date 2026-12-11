'use client'

import { useState } from 'react'
import Image from 'next/image'
import { MapPin, Heart, Ticket } from 'lucide-react'

interface HomeEvent {
  id: string
  name: string
  date: string
  time: string
  city: string
  imageUrl: string
  eventLink: string
  likes: number
}

export function HomeEventCard({ event, hot }: { event: HomeEvent; hot?: boolean }) {
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(event.likes)

  function handleLike(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setLiked(l => !l)
    setLikeCount(c => liked ? c - 1 : c + 1)
  }

  return (
    <div className="flex-shrink-0 w-44 sm:w-52 rounded-xl overflow-hidden bg-gray-900 shadow hover:shadow-lg transition-shadow flex flex-col" style={{ scrollSnapAlign: 'start' }}>
      {/* Image */}
      <div className="relative h-44 sm:h-52 w-full bg-gray-800">
        {event.imageUrl && (
          <Image
            src={event.imageUrl}
            alt={event.name}
            fill
            className="object-cover"
            sizes="208px"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        {/* Date pill */}
        <span className="absolute top-2 left-2 rounded-full bg-black/60 backdrop-blur-sm text-white text-[11px] font-medium px-2 py-0.5">
          {event.date}
        </span>
        {event.time !== 'All day' && (
          <span className="absolute top-2 right-2 rounded-full bg-emerald-500/80 text-white text-[10px] font-semibold px-2 py-0.5">
            {event.time}
          </span>
        )}
        {hot && (
          <span className="absolute bottom-2 left-2 rounded-full bg-orange-500 text-white text-xs font-bold px-2.5 py-1 flex items-center gap-1 shadow-lg z-10">
            🔥 Hot
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col flex-1 bg-gray-900">
        <p className="text-white text-xs font-semibold leading-tight line-clamp-2 mb-1">{event.name}</p>
        <p className="text-white/60 text-[11px] flex items-center gap-1 mb-3">
          <MapPin className="h-3 w-3 flex-shrink-0" />{event.city}
        </p>

        {/* Buttons */}
        <div className="flex items-center gap-2 mt-auto">
          {event.eventLink && (
            <a
              href={event.eventLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-semibold py-1.5 transition-colors"
            >
              <Ticket className="h-3 w-3" /> Tickets
            </a>
          )}
          <button
            onClick={handleLike}
            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${liked ? 'bg-red-500 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
          >
            <Heart className={`h-3 w-3 ${liked ? 'fill-current' : ''}`} />
            {likeCount}
          </button>
        </div>
      </div>
    </div>
  )
}
