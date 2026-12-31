/** One end of a loaded bar, using competition bumper-plate colors. Decorative. */
export function Barbell({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 420 200" aria-hidden="true">
      <rect x="0" y="94" width="150" height="12" fill="#8d9399" />
      <rect x="150" y="80" width="12" height="40" rx="2" fill="#b9bdc0" />
      <rect x="162" y="89" width="220" height="22" rx="3" fill="#b9bdc0" />
      <rect x="164" y="6" width="34" height="188" rx="7" fill="#d62f36" />
      <rect x="201" y="6" width="30" height="188" rx="7" fill="#2f6fd0" />
      <rect x="234" y="22" width="25" height="156" rx="6" fill="#f5b81c" />
      <rect x="262" y="42" width="20" height="116" rx="5" fill="#2f9457" />
      <rect x="286" y="78" width="18" height="44" rx="4" fill="#6b7178" />
    </svg>
  )
}
