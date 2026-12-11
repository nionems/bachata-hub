'use client'

import { Card } from "@/components/ui/card"
import { MapPin, ChevronDown, ChevronUp, X, Instagram, Facebook, Globe, Heart } from "lucide-react"
import { useState } from "react"
import Link from "next/link"
import { School } from "@/types/school"
import { schoolToSlug } from "@/lib/school-slug"

interface SchoolViewCardProps {
  school: School
  likesCount?: number
  isLiked?: boolean
  onLike?: (e: React.MouseEvent) => void
}

export function SchoolViewCard({ school, likesCount = 0, isLiked = false, onLike }: SchoolViewCardProps) {
  const [isCommentExpanded, setIsCommentExpanded] = useState(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (school.imageUrl) {
      setIsImageModalOpen(true);
    }
  }

  return (
    <>
      <Card className="relative overflow-hidden group cursor-pointer h-[280px] sm:h-[320px]">
        <Link
          href={`/schools/${schoolToSlug(school.name)}`}
          className="absolute inset-0 z-10"
          aria-label={`View ${school.name}`}
          onClick={() => fetch(`/api/schools/${school.id}/click`, { method: 'POST' }).catch(() => {})}
        />
        <div
          className="relative h-full cursor-pointer"
          onClick={handleImageClick}
        >
          {school.imageUrl ? (
            <img
              src={school.imageUrl}
              alt={school.name}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-emerald-800 to-emerald-600 flex items-center justify-center">
              <span className="text-white/60 text-4xl">🎵</span>
            </div>
          )}
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          

          
          {/* School Name Sticker - Top Center */}
          <div className="absolute top-3 left-1/2 transform -translate-x-1/2 z-20 bg-emerald-600/80 backdrop-blur-md border border-white/30 text-white text-xs font-bold px-4 py-1.5 shadow-2xl max-w-[calc(100%-0.5rem)] hover:shadow-emerald-200 transition-all duration-300 rounded-full">
            <span className="truncate block drop-shadow-sm">{school.name}</span>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 sm:p-4 pointer-events-none">
          {/* pointer-events re-enabled on interactive children below */}
          <div className="flex items-center gap-2 text-[10px] text-gray-200 mt-1">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{school.location}, {school.state}</span>
          </div>
          {school.comment && (
            <div className="mt-1 relative">
              <div className={`text-xs sm:text-sm text-gray-300 ${!isCommentExpanded ? 'line-clamp-1' : 'max-h-32 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent border-r border-white/10'}`}>
                {school.comment}
              </div>
              {isCommentExpanded && school.comment.length > 200 && (
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-gradient-to-l from-black/40 to-transparent pointer-events-none"></div>
              )}
              {school.comment.length > 50 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsCommentExpanded(!isCommentExpanded);
                  }}
                  className="text-primary hover:text-primary/80 text-xs mt-1 flex items-center gap-1 transition-colors duration-200"
                >
                  {isCommentExpanded ? (
                    <>
                      Show Less <ChevronUp className="h-3 w-3" />
                    </>
                  ) : (
                    <>
                      Show More <ChevronDown className="h-3 w-3" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
          <div className="flex items-center justify-between mt-2 pointer-events-auto">
            <div className="flex gap-2">
              {school.instagramUrl && (
                <a
                  href={school.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-30 p-1.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-full transition-colors duration-200"
                  title="Instagram"
                >
                  <Instagram className="h-4 w-4" />
                </a>
              )}
              {school.facebookUrl && (
                <a
                  href={school.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-30 p-1.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-full transition-colors duration-200"
                  title="Facebook"
                >
                  <Facebook className="h-4 w-4" />
                </a>
              )}
              {school.website && (
                <a
                  href={school.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-30 p-1.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-full transition-colors duration-200"
                  title="Website"
                >
                  <Globe className="h-4 w-4" />
                </a>
              )}
            </div>
            {onLike && (
              <button
                onClick={(e) => { e.stopPropagation(); onLike(e) }}
                className="relative z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
                title="Like this school"
              >
                <Heart className={`h-4 w-4 transition-colors drop-shadow ${isLiked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
                <span className={`text-xs font-bold ${isLiked ? 'text-red-400' : 'text-white'}`}>{likesCount}</span>
              </button>
            )}
          </div>
        </div>

        {/* Darker overlay when comment is expanded */}
        {isCommentExpanded && school.comment && (
          <div className="absolute inset-0 bg-black/60 z-15" />
        )}
      </Card>

      {/* Image Modal */}
      {isImageModalOpen && (
        <div 
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setIsImageModalOpen(false)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            onClick={() => setIsImageModalOpen(false)}
          >
            <X className="h-8 w-8" />
          </button>
          <img
            src={school.imageUrl}
            alt={school.name}
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
} 