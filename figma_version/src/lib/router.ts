import { useEffect, useState } from 'react'

export const navigate = (path: string) => {
  if (window.location.hash !== '#' + path) window.location.hash = path
  window.scrollTo({ top: 0 })
}

export function useRoute() {
  const read = () => window.location.hash.replace(/^#/, '') || '/'
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => setPath(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return path
}
