import { IconDumbbell } from './icons'

export function Brand({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.75 ${className}`}>
      <span className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
        <IconDumbbell size={20} />
      </span>
      <span className="text-[15.5px] font-semibold tracking-[-0.015em]">P-Latte Gym</span>
    </div>
  )
}
