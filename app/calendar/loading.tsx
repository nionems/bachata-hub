export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="text-center mb-4 sm:mb-12">
          <div className="h-9 w-64 bg-gray-200 rounded-lg animate-pulse mx-auto mb-3" />
          <div className="h-5 w-80 bg-gray-200 rounded animate-pulse mx-auto" />
        </div>
        <div className="h-96 bg-gray-200 rounded-xl animate-pulse w-full" />
      </div>
    </div>
  )
}
