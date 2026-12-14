"use client"

import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Clock, MapPin, ExternalLink } from 'lucide-react'

interface CalEvent {
  id: string
  name: string
  start: string
  end?: string
  location: string
  htmlLink?: string
  ticketLink?: string
  calendarCity: string
  startTime: string
}

interface Props {
  events: CalEvent[]
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const CITY_COLORS: Record<string, { dot: string; label: string }> = {
  sydney:      { dot: 'bg-emerald-500', label: 'Sydney' },
  melbourne:   { dot: 'bg-violet-500',  label: 'Melbourne' },
  brisbane:    { dot: 'bg-amber-500',   label: 'Brisbane' },
  'gold-coast':{ dot: 'bg-yellow-500',  label: 'Gold Coast' },
  perth:       { dot: 'bg-sky-500',     label: 'Perth' },
  adelaide:    { dot: 'bg-rose-500',    label: 'Adelaide' },
  canberra:    { dot: 'bg-indigo-500',  label: 'Canberra' },
  darwin:      { dot: 'bg-orange-500',  label: 'Darwin' },
  hobart:      { dot: 'bg-teal-500',    label: 'Hobart' },
}

function dotColor(city: string) {
  return CITY_COLORS[city]?.dot ?? 'bg-emerald-500'
}

export function MonthCalendar({ events }: Props) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const todayKey = today.toLocaleDateString('en-CA')

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalEvent[]> = {}
    for (const e of events) {
      const key = e.start.slice(0, 10)
      if (!map[key]) map[key] = []
      map[key].push(e)
    }
    return map
  }, [events])

  const { daysInMonth, startOffset } = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const startOffset = (firstDay + 6) % 7 // Monday = 0
    return { daysInMonth, startOffset }
  }, [viewYear, viewMonth])

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
    setSelectedDate(null)
  }

  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
    setSelectedDate(null)
  }

  const citiesThisView = useMemo(() => {
    const seen = new Set<string>()
    for (const e of events) {
      const key = e.start.slice(0, 10)
      const y = parseInt(key.slice(0, 4))
      const m = parseInt(key.slice(5, 7)) - 1
      if (y === viewYear && m === viewMonth) seen.add(e.calendarCity)
    }
    return [...seen].filter(c => CITY_COLORS[c])
  }, [events, viewYear, viewMonth])

  const selectedEvents = selectedDate ? (eventsByDate[selectedDate] ?? []) : []

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-900 shadow-sm">

      {/* ── Header ── */}
      <div className="bg-emerald-600 px-4 py-3 flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h3 className="text-white font-bold text-base tracking-tight">
          {MONTHS[viewMonth]} {viewYear}
        </h3>
        <button
          onClick={nextMonth}
          className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
          aria-label="Next month"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* ── Day-of-week headers ── */}
      <div className="grid grid-cols-7 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        {DAYS.map(d => (
          <div key={d} className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            {d}
          </div>
        ))}
      </div>

      {/* ── Grid ── */}
      <div className="grid grid-cols-7 divide-x divide-y divide-gray-100 dark:divide-gray-800">
        {/* Empty leading cells */}
        {Array.from({ length: startOffset }).map((_, i) => (
          <div key={`pre-${i}`} className="min-h-[52px] sm:min-h-[64px] bg-gray-50/60 dark:bg-gray-800/30" />
        ))}

        {/* Day cells */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1
          const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const dayEvents = eventsByDate[dateKey] ?? []
          const isToday = dateKey === todayKey
          const isSelected = dateKey === selectedDate
          const isPast = dateKey < todayKey

          return (
            <button
              key={day}
              onClick={() => setSelectedDate(isSelected ? null : dateKey)}
              className={`min-h-[52px] sm:min-h-[64px] p-1 sm:p-1.5 text-left transition-colors focus:outline-none focus:ring-inset focus:ring-1 focus:ring-emerald-400
                ${isSelected ? 'bg-emerald-50 dark:bg-emerald-900/25' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'}
                ${isPast && !isToday ? 'opacity-40' : ''}
              `}
            >
              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold leading-none
                ${isToday
                  ? 'bg-emerald-500 text-white'
                  : isSelected
                  ? 'ring-2 ring-emerald-400 text-emerald-700 dark:text-emerald-300'
                  : 'text-gray-700 dark:text-gray-300'}
              `}>
                {day}
              </span>

              {dayEvents.length > 0 && (
                <div className="flex flex-wrap gap-[3px] mt-1">
                  {dayEvents.slice(0, 3).map((e, idx) => (
                    <span key={idx} className={`w-1.5 h-1.5 rounded-full ${dotColor(e.calendarCity)}`} />
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="text-[9px] font-semibold text-gray-400 leading-[6px]">
                      +{dayEvents.length - 3}
                    </span>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Selected day panel ── */}
      {selectedDate && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 animate-in slide-in-from-top-1 duration-150">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
            {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-AU', {
              weekday: 'long', day: 'numeric', month: 'long',
            })}
          </p>

          {selectedEvents.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500 italic">No events on this day.</p>
          ) : (
            <div className="space-y-2">
              {selectedEvents.map(e => (
                <a
                  key={e.id}
                  href={e.ticketLink || e.htmlLink || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors group"
                >
                  <span className={`mt-1.5 w-2.5 h-2.5 rounded-full flex-shrink-0 ${dotColor(e.calendarCity)}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 leading-snug">
                      {e.name}
                    </p>
                    <div className="flex flex-wrap gap-x-3 mt-0.5">
                      {e.startTime && (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="h-3 w-3" />{e.startTime}
                        </span>
                      )}
                      {e.location && (
                        <span className="text-xs text-gray-400 flex items-center gap-1 truncate max-w-[180px]">
                          <MapPin className="h-3 w-3" />{e.location.split(',')[0]}
                        </span>
                      )}
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-gray-300 group-hover:text-emerald-500 flex-shrink-0 mt-1 transition-colors" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── City legend ── */}
      {citiesThisView.length > 1 && (
        <div className="border-t border-gray-100 dark:border-gray-800 px-4 py-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {citiesThisView.map(city => (
            <span key={city} className="flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-gray-500">
              <span className={`w-2 h-2 rounded-full ${CITY_COLORS[city].dot}`} />
              {CITY_COLORS[city].label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
