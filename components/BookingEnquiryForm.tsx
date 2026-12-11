'use client'

import { useState } from 'react'
import { Send, CheckCircle } from 'lucide-react'

type EntityType = 'instructor' | 'dj' | 'media'

interface Props {
  entityId: string
  entityType: EntityType
  entityName: string
}

const EVENT_TYPES: Record<EntityType, string[]> = {
  instructor: [
    'Private lesson',
    'Wedding first dance',
    'Group workshop',
    'Corporate event',
    'Other',
  ],
  dj: [
    'Wedding reception',
    'Private party',
    'Social dance event',
    'Corporate event',
    'Festival / competition',
    'Other',
  ],
  media: [
    'Wedding photography / video',
    'Social dance event coverage',
    'Private shoot',
    'Corporate event',
    'Social media content',
    'Other',
  ],
}

const LABELS: Record<EntityType, { title: string; subtitle: string; color: string; btn: string }> = {
  instructor: {
    title: 'Book a Lesson',
    subtitle: 'Send an enquiry and they will get back to you.',
    color: 'bg-purple-600',
    btn: 'bg-purple-600 hover:bg-purple-700',
  },
  dj: {
    title: 'Book this DJ',
    subtitle: 'Send an enquiry and they will get back to you.',
    color: 'bg-indigo-600',
    btn: 'bg-indigo-600 hover:bg-indigo-700',
  },
  media: {
    title: 'Book this Photographer',
    subtitle: 'Send an enquiry and they will get back to you.',
    color: 'bg-rose-600',
    btn: 'bg-rose-600 hover:bg-rose-700',
  },
}

export function BookingEnquiryForm({ entityId, entityType, entityName }: Props) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    eventType: '',
    eventDate: '',
    message: '',
  })
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const label = LABELS[entityType]
  const eventTypes = EVENT_TYPES[entityType]

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('sending')
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityId, entityType, entityName, ...form }),
      })
      if (res.ok) {
        setStatus('sent')
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm text-center">
        <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-800 mb-1">Enquiry sent!</h3>
        <p className="text-gray-500 text-sm">
          {entityName} will get back to you soon.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className={`${label.color} px-5 py-4`}>
        <h2 className="text-white font-semibold text-lg">{label.title}</h2>
        <p className="text-white/80 text-sm mt-0.5">{label.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Your name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Jane Smith"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="jane@example.com"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="+61 4xx xxx xxx"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type of event</label>
          <select
            name="eventType"
            value={form.eventType}
            onChange={handleChange}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400 bg-white"
          >
            <option value="">Select…</option>
            {eventTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Event date</label>
          <input
            type="date"
            name="eventDate"
            value={form.eventDate}
            onChange={handleChange}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Message <span className="text-red-500">*</span>
          </label>
          <textarea
            name="message"
            required
            value={form.message}
            onChange={handleChange}
            rows={4}
            placeholder="Tell them about your event, what you're looking for, any questions…"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-purple-400 resize-none"
          />
        </div>

        {status === 'error' && (
          <p className="text-red-500 text-sm">Something went wrong. Please try again.</p>
        )}

        <button
          type="submit"
          disabled={status === 'sending'}
          className={`w-full ${label.btn} text-white font-semibold py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60`}
        >
          <Send className="h-4 w-4" />
          {status === 'sending' ? 'Sending…' : 'Send Enquiry'}
        </button>
      </form>
    </div>
  )
}
