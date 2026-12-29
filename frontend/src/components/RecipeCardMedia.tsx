import { ImageOff, Play } from 'lucide-react'
import { RecipeCardSaveButton } from './RecipeCardSaveButton'
import {
  Media,
  Photograph,
  PhotoPlaceholder,
  VideoBadge,
} from './RecipeCard.styles'

interface RecipeCardMediaProps {
  title: string
  imageUrl: string
  imageAlt: string
  videoDuration?: string
  saved: boolean
  onSavedChange?: (saved: boolean) => void
  showSaveButton: boolean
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
  showSaveButton,
  saveDisabled,
  hasOpenAction,
}: RecipeCardMediaProps) {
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
        <RecipeCardSaveButton
          title={title}
          saved={saved}
          onSavedChange={onSavedChange}
          disabled={saveDisabled}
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
