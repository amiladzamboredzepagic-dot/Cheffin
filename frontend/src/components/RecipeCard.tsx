import { RecipeCardContent } from './RecipeCardContent'
import { RecipeCardMedia } from './RecipeCardMedia'
import { CardOpenButton, CardRoot } from './RecipeCard.styles'

export interface RecipeCardProps {
  title: string
  imageUrl: string
  imageAlt: string
  metadata: string
  context?: string
  tag?: string
  rating?: number
  inspirationOrder?: number
  titleKey?: string
  imageAltKey?: string
  minutes?: number
  calories?: number
  tagKey?: string
  videoDuration?: string
  saved?: boolean
  onSavedChange?: (saved: boolean) => void
  liked?: boolean
  onLikedChange?: (liked: boolean) => void
  variant?: 'default' | 'inspiration'
  showSaveButton?: boolean
  showLikeButton?: boolean
  saveDisabled?: boolean
  onOpen?: () => void
  openLabel?: string
  openTarget?: 'dialog' | 'page'
}

export function RecipeCard({
  title,
  imageUrl,
  imageAlt,
  metadata,
  context = '',
  tag,
  rating,
  videoDuration,
  saved = false,
  onSavedChange,
  liked = false,
  onLikedChange,
  variant = 'default',
  showSaveButton = true,
  showLikeButton = false,
  saveDisabled = false,
  onOpen,
  openLabel,
  openTarget = 'dialog',
}: RecipeCardProps) {
  return (
    <CardRoot
      as="article"
      direction="column"
      align="flex-start"
      gap={0}
      className={`recipe-card-${variant}`}
    >
      {onOpen && (
        <CardOpenButton
          type="button"
          aria-label={openLabel ?? title}
          aria-haspopup={openTarget === 'dialog' ? 'dialog' : undefined}
          onClick={onOpen}
        />
      )}
      <RecipeCardMedia
        title={title}
        imageUrl={imageUrl}
        imageAlt={imageAlt}
        videoDuration={videoDuration}
        saved={saved}
        onSavedChange={onSavedChange}
        liked={liked}
        onLikedChange={onLikedChange}
        showSaveButton={showSaveButton}
        showLikeButton={showLikeButton}
        saveDisabled={saveDisabled}
        hasOpenAction={Boolean(onOpen)}
      />
      <RecipeCardContent
        title={title}
        metadata={metadata}
        context={context}
        tag={tag}
        rating={rating}
        variant={variant}
      />
    </CardRoot>
  )
}
