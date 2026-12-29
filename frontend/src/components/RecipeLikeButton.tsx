import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart } from 'lucide-react'
import { ActionButton } from './ui/actions/ActionButton'
import { LikeButton } from './RecipeCard.styles'

interface RecipeLikeButtonProps {
  title: string
  liked?: boolean
  onLikedChange?: (liked: boolean) => void
  display?: 'icon' | 'action'
}

export function RecipeLikeButton({
  title,
  liked = false,
  onLikedChange,
  display = 'icon',
}: RecipeLikeButtonProps) {
  const { t } = useTranslation()
  const [localLiked, setLocalLiked] = useState(liked)
  const isLiked = onLikedChange ? liked : localLiked
  const label = t(isLiked ? 'recipeCard.unlike' : 'recipeCard.like', { title })

  const heart = (
    <Heart
      size={17}
      strokeWidth={1.7}
      fill={isLiked ? 'currentColor' : 'none'}
      aria-hidden="true"
    />
  )

  const handleClick = () => {
    if (onLikedChange) onLikedChange(!isLiked)
    else setLocalLiked((current) => !current)
  }

  if (display === 'action') {
    return (
      <ActionButton
        kind="secondary"
        startIcon={heart}
        onClick={handleClick}
        aria-pressed={isLiked}
        text={label}
        sx={{ maxWidth: '100%', px: 2.5, borderRadius: 5 }}
      />
    )
  }

  return (
    <LikeButton
      aria-label={label}
      aria-pressed={isLiked}
      onClick={handleClick}
      size="small"
    >
      {heart}
    </LikeButton>
  )
}
