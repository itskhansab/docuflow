import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { canonicalUrlForPath } from '../../data/seo'

function canonicalLinks(): HTMLLinkElement[] {
  return Array.from(document.querySelectorAll<HTMLLinkElement>('link')).filter((link) =>
    link.rel
      .toLowerCase()
      .split(/\s+/)
      .includes('canonical'),
  )
}

export function CanonicalUrl() {
  const { pathname } = useLocation()

  useEffect(() => {
    const canonical = canonicalUrlForPath(pathname)
    const links = canonicalLinks()

    if (!canonical) {
      links.forEach((link) => link.remove())
      return
    }

    let link = links[0]
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }

    links.slice(1).forEach((duplicate) => duplicate.remove())

    if (link.getAttribute('href') !== canonical) {
      link.setAttribute('href', canonical)
    }
  }, [pathname])

  return null
}
