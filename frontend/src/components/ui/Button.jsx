
import React from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

const buttonVariants = {
  primary: 'bg-primary text-white hover:bg-primary-600 active:bg-primary-700 active:scale-95 shadow-sm focus-visible:ring-primary/40',
  secondary: 'bg-white border border-gray-300 text-body-dark hover:bg-gray-50 hover:text-gray-900 active:bg-gray-100 active:scale-95 focus-visible:ring-gray-300 shadow-sm',
  outline: 'bg-transparent border border-primary text-primary hover:bg-primary-50 active:scale-95 focus-visible:ring-primary/30',
  danger: 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 active:scale-95 focus-visible:ring-rose-300',
  ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 hover:text-gray-900 active:scale-95 focus-visible:ring-gray-300',
  link: 'bg-transparent text-primary hover:underline p-0 h-auto font-medium',
}

const buttonSizes = {
  xs: 'px-2.5 py-1 text-xs rounded-md font-medium gap-1.5',
  sm: 'px-3 py-1.5 text-xs rounded-md font-medium gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg font-medium gap-2',
  lg: 'px-5 py-2.5 text-base rounded-lg font-semibold gap-2',
  icon: 'p-2 rounded-lg',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  disabled = false,
  loading = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  fullWidth = false,
  type = 'button',
  ...props
}) {
  const iconClasses =
    size === 'xs' || size === 'sm'
      ? 'w-3.5 h-3.5 shrink-0'
      : 'w-4 h-4 shrink-0'

  const hasLeftIcon =
    typeof LeftIcon === 'function' ||
    (typeof LeftIcon === 'object' && LeftIcon !== null)

  const hasRightIcon =
    typeof RightIcon === 'function' ||
    (typeof RightIcon === 'object' && RightIcon !== null)

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:pointer-events-none select-none',
        buttonVariants[variant] || buttonVariants.primary,
        buttonSizes[size] || buttonSizes.md,
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className={cn(iconClasses, 'animate-spin')} />
      ) : hasLeftIcon ? (
        <LeftIcon className={iconClasses} />
      ) : null}

      {children}

      {!loading && hasRightIcon && (
        <RightIcon className={iconClasses} />
      )}
    </button>
  )
}
