const SPARKLES = Array.from({ length: 16 }, (_, i) => i)

/** The tick drawn inside the check-in circle, with sparkles flying out around it. */
export function VerifiedBurst() {
  return (
    <span className="absolute inset-0" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="size-full">
        <path className="verified-tick" pathLength={1} d="M31 51.5 44.5 65 70 37.5" />
      </svg>
      {SPARKLES.map((i) => (
        <i key={i} className="sparkle" style={{ rotate: `${i * 22.5}deg` }} />
      ))}
    </span>
  )
}
