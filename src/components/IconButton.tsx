import type { ReactNode } from 'react'

interface IconButtonProps {
  onClick: () => void
  label: string
  children: ReactNode
  className?: string
  disabled?: boolean
}

function IconButton({
  onClick,
  label,
  children,
  className = '',
  disabled = false,
}: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`p-1.5 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-30 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  )
}

export default IconButton
