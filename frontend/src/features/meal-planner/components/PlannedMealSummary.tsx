import { useTranslation } from 'react-i18next'
import type { PlannedMealRecipe } from '../mealPlanner.data'
import {
  PlannedMealButton,
  PlannedMealImage,
  PlannedMealMetadata,
  PlannedMealName,
} from '../MealPlannerPage.styles'

interface PlannedMealSummaryProps {
  recipe: PlannedMealRecipe
  onClick: (recipe: PlannedMealRecipe) => void
}

export function PlannedMealSummary({
  recipe,
  onClick,
}: PlannedMealSummaryProps) {
  const { t } = useTranslation()

  return (
    <PlannedMealButton
      type="button"
      aria-label={t('mealPlanner.viewRecipe', { title: recipe.title })}
      onClick={() => onClick(recipe)}
    >
      {(recipe.photoBase64 && recipe.photoContentType) || recipe.imageUrl ? (
        <PlannedMealImage
          src={
            recipe.photoBase64 && recipe.photoContentType
              ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
              : (recipe.imageUrl ?? '')
          }
          alt=""
        />
      ) : null}
      <PlannedMealName>{recipe.title}</PlannedMealName>
      <PlannedMealMetadata>
        {t('library.recipeMetadata', {
          minutes: recipe.prepTimeMinutes,
          count: recipe.servings,
        })}
      </PlannedMealMetadata>
    </PlannedMealButton>
  )
}
