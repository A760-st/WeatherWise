import { useCallback, useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../services/weather'
import type { Place } from '../types/weather'
import { parseCoordinates } from '../utils/locations'

interface UseLocationSearchOptions {
  query: string
  onSelect: (place: Place) => void
  debounceMs?: number
}

export function useLocationSearch({
  query,
  onSelect,
  debounceMs = 260,
}: UseLocationSearchOptions) {
  const [results, setResults] = useState<Place[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const pendingEnterRef = useRef(false)
  const requestIdRef = useRef(0)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  const clearResults = useCallback(() => {
    setResults([])
    setSearchError(null)
    pendingEnterRef.current = false
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    requestIdRef.current += 1
    const currentRequestId = requestIdRef.current

    setResults([])
    setSearchError(null)

    if (!trimmed) {
      setSearching(false)
      pendingEnterRef.current = false
      return
    }

    const parsedCoords = parseCoordinates(trimmed)
    if (parsedCoords) {
      setSearching(false)
      setResults([parsedCoords])
      if (pendingEnterRef.current) {
        pendingEnterRef.current = false
        onSelectRef.current(parsedCoords)
      }
      return
    }

    const controller = new AbortController()
    setSearching(true)

    const timer = window.setTimeout(async () => {
      try {
        const places = await searchPlaces(trimmed, controller.signal)
        if (
          controller.signal.aborted ||
          requestIdRef.current !== currentRequestId
        )
          return

        setResults(places)
        setSearching(false)

        if (pendingEnterRef.current && places.length > 0) {
          pendingEnterRef.current = false
          onSelectRef.current(places[0])
        } else {
          pendingEnterRef.current = false
        }
      } catch (error) {
        if (
          controller.signal.aborted ||
          requestIdRef.current !== currentRequestId
        )
          return
        setSearching(false)
        pendingEnterRef.current = false
        setSearchError(
          error instanceof Error
            ? error.message
            : 'Unable to search locations.',
        )
      }
    }, debounceMs)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, debounceMs])

  const submitSearch = useCallback(
    (preferredIndex = 0): boolean => {
      const trimmed = query.trim()
      if (!trimmed) return false

      const parsedCoords = parseCoordinates(trimmed)
      if (parsedCoords) {
        pendingEnterRef.current = false
        onSelectRef.current(parsedCoords)
        return true
      }

      if (results.length > 0) {
        const target = results[preferredIndex] ?? results[0]
        if (target) {
          pendingEnterRef.current = false
          onSelectRef.current(target)
          return true
        }
      }

      pendingEnterRef.current = true
      return false
    },
    [query, results],
  )

  return {
    results,
    searching,
    searchError,
    clearResults,
    submitSearch,
  }
}
