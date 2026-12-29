import { Heart } from 'lucide-react'
import { ActionButton } from './ui/actions/ActionButton'

interface RecipeLikeControlProps {
  display: 'inline' | 'action'
  isLiked: boolean
  label: string
  likesCount: number
  loading: boolean
  onClick: () => void
}

export function RecipeLikeControl({
  display,
  isLiked,
  label,
  likesCount,
  loading,
  onClick,
}: RecipeLikeControlProps) {
  const heart = (
    <Heart
      size={display === 'inline' ? 20 : 17}
      strokeWidth={1.7}
      fill={isLiked ? 'currentColor' : 'none'}
      aria-hidden="true"
    />
  )

  if (display === 'action') {
    return (
      <ActionButton
        kind="secondary"
        startIcon={heart}
        onClick={onClick}
        disabled={loading}
        aria-pressed={isLiked}
        text={likesCount > 0 ? likesCount : undefined}
        sx={{
          maxWidth: '100%',
          height: 42,
          px: 2.25,
          borderRadius: 999,
          border: 'none',
          backgroundColor: 'background.paper',
          color: isLiked ? 'primary.main' : 'text.primary',
          '&:hover': {
            backgroundColor: 'background.paper',
          },
        }}
      />
    )
  }

  return (
    <ActionButton
      kind="secondary"
      startIcon={heart}
      onClick={onClick}
      disabled={loading}
      aria-pressed={isLiked}
      aria-label={label}
      text={likesCount > 0 ? likesCount : undefined}
      sx={{
        position: 'relative',
        zIndex: 2,
        minWidth: 0,
        height: 34,
        px: 0.75,
        border: 'none',
        borderRadius: 2,
        backgroundColor: 'transparent',
        color: isLiked ? 'primary.main' : 'text.secondary',
        boxShadow: 'none',
        whiteSpace: 'nowrap',
        '&:hover': {
          backgroundColor: 'action.hover',
          boxShadow: 'none',
        },
      }}
    />
  )
}
