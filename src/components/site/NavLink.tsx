'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function NavLink({ href, label }: { href: string; label: string }) {
  const path = usePathname()
  const isInside = path.startsWith(`${href}/`)

  return (
    <Link href={href} aria-current={path === href ? 'page' : isInside || undefined}>
      {label}
    </Link>
  )
}
