import { Star } from 'lucide-react'
import {
  RecipeContext,
  RecipeDetails,
  RecipeInformation,
  RecipeMetadata,
  RecipeRating,
  RecipeTag,
  RecipeTitle,
} from './RecipeCard.styles'

interface RecipeCardContentProps {
  title: string
  metadata: string
  context: string
  tag?: string
  rating?: number
  variant: 'default' | 'inspiration'
}

export function RecipeCardContent({
  title,
  metadata,
  context,
  tag,
  rating,
  variant,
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
        <RecipeMetadata>{metadata}</RecipeMetadata>
        {rating !== undefined && (
          <RecipeRating>
            <Star size={12} fill="currentColor" aria-hidden="true" /> {rating}
          </RecipeRating>
        )}
      </RecipeDetails>
    </RecipeInformation>
  )
}
