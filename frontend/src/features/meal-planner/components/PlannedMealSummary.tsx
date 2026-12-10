import { useTranslation } from 'react-i18next'
import type { PlannedMealRecipe } from '../mealPlanner.data'
import {
  PlannedMealImage,
  PlannedMealMetadata,
  PlannedMealName,
} from '../MealPlannerPage.styles'

interface PlannedMealSummaryProps {
  recipe: PlannedMealRecipe
}

export function PlannedMealSummary({ recipe }: PlannedMealSummaryProps) {
  const { t } = useTranslation()

  return (
    <>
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
    </>
  )
}
