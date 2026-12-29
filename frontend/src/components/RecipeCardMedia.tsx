import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bookmark, ImageOff, Play } from 'lucide-react'
import { RecipeLikeButton } from './RecipeLikeButton'
import {
  Media,
  Photograph,
  PhotoPlaceholder,
  SaveButton,
  VideoBadge,
} from './RecipeCard.styles'

interface RecipeCardMediaProps {
  title: string
  imageUrl: string
  imageAlt: string
  videoDuration?: string
  saved: boolean
  onSavedChange?: (saved: boolean) => void
  liked?: boolean
  onLikedChange?: (liked: boolean) => void
  showSaveButton: boolean
  showLikeButton: boolean
  saveDisabled: boolean
  hasOpenAction: boolean
}

export function RecipeCardMedia({
  title,
  imageUrl,
  imageAlt,
  videoDuration,
  saved,
  onSavedChange,
  liked,
  onLikedChange,
  showSaveButton,
  showLikeButton,
  saveDisabled,
  hasOpenAction,
}: RecipeCardMediaProps) {
  const { t } = useTranslation()
  const [localSaved, setLocalSaved] = useState(saved)
  const isSaved = onSavedChange ? saved : localSaved

  return (
    <Media
      className="recipe-card-media"
      sx={
        hasOpenAction
          ? {
              zIndex: 2,
              pointerEvents: 'none',
              '& button': { pointerEvents: 'auto' },
            }
          : undefined
      }
    >
      {imageUrl ? (
        <Photograph src={imageUrl} alt={imageAlt} loading="lazy" />
      ) : (
        <PhotoPlaceholder>
          <ImageOff size={36} strokeWidth={1.7} aria-hidden="true" />
        </PhotoPlaceholder>
      )}
      {showSaveButton && (
        <SaveButton
          aria-label={t(
            isSaved ? 'recipeCard.removeSaved' : 'recipeCard.save',
            { title },
          )}
          aria-pressed={isSaved}
          disabled={saveDisabled}
          onClick={() => {
            if (onSavedChange) onSavedChange(!isSaved)
            else setLocalSaved((current) => !current)
          }}
          size="small"
        >
          <Bookmark
            size={18}
            strokeWidth={1.7}
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </SaveButton>
      )}
      {showLikeButton && (
        <RecipeLikeButton
          title={title}
          liked={liked}
          onLikedChange={onLikedChange}
        />
      )}
      {videoDuration && (
        <VideoBadge gap={0.75} align="center">
          <Play size={12} fill="currentColor" aria-hidden="true" />
          <span>{videoDuration}</span>
        </VideoBadge>
      )}
    </Media>
  )
}
