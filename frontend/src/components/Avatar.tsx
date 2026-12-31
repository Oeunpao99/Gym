import { useState } from 'react'
import { initials } from '../utils/initials'

const BASE = 'inline-flex shrink-0 items-center justify-center bg-accent-soft leading-none font-semibold text-accent-text object-cover'
const SIZES = { sm: 'size-7.5 rounded-lg text-[11.5px]', lg: 'size-16 rounded-xl text-[22px]' }

interface AvatarProps {
  name: string
  photoUrl?: string | null
  size?: keyof typeof SIZES
}

export function Avatar({ name, photoUrl, size = 'sm' }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const className = `${BASE} ${SIZES[size]}`
  if (photoUrl && photoUrl !== failedUrl) {
    return <img className={className} src={photoUrl} alt="" loading="lazy" onError={() => setFailedUrl(photoUrl)} />
  }
  return (
    <span className={className} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
