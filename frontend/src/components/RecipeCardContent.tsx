import { Star } from 'lucide-react'
import { RecipeLikeButton } from './RecipeLikeButton'
import {
  RecipeContext,
  RecipeDetails,
  RecipeInformation,
  RecipeMetadata,
  RecipeMetadataGroup,
  RecipeRating,
  RecipeTag,
  RecipeTitle,
} from './RecipeCard.styles'

interface RecipeCardContentProps {
  recipeId?: string
  title: string
  metadata: string
  context: string
  tag?: string
  rating?: number
  variant: 'default' | 'inspiration'
  liked: boolean
  likesCount: number
  showLikeButton: boolean
}

export function RecipeCardContent({
  recipeId,
  title,
  metadata,
  context,
  tag,
  rating,
  variant,
  liked,
  likesCount,
  showLikeButton,
}: RecipeCardContentProps) {
  return (
    <RecipeInformation
      direction="column"
      align="flex-start"
      gap={0}
      className="recipe-information"
    >
      {tag && <RecipeTag>{tag}</RecipeTag>}
      <RecipeTitle
        as={variant === 'inspiration' ? 'h3' : 'h2'}
        title={title}
        className="recipe-card-title"
      >
        {title}
      </RecipeTitle>
      {context && <RecipeContext>{context}</RecipeContext>}
      <RecipeDetails>
        <RecipeMetadataGroup>
          <RecipeMetadata>{metadata}</RecipeMetadata>
          {rating !== undefined && (
            <RecipeRating>
              <Star size={12} fill="currentColor" aria-hidden="true" /> {rating}
            </RecipeRating>
          )}
        </RecipeMetadataGroup>
        {showLikeButton && recipeId && (
          <RecipeLikeButton
            recipeId={recipeId}
            title={title}
            liked={liked}
            likesCount={likesCount}
            display="inline"
          />
        )}
      </RecipeDetails>
    </RecipeInformation>
  )
}
