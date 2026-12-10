import { useTranslation } from 'react-i18next'
import type { Meal, PlannedMealRecipe } from '../mealPlanner.data'
import { MealCard, MealLabel } from '../MealPlannerPage.styles'
import { MealPlannerEmptySlot } from './MealPlannerEmptySlot'
import { PlannedMealSummary } from './PlannedMealSummary'

interface MealPlannerMealSlotProps {
  date: Date
  meal: Meal
  recipe?: PlannedMealRecipe
  onAddMeal: (date: Date, meal: Meal) => void
  onViewRecipe: (recipe: PlannedMealRecipe) => void
}

export function MealPlannerMealSlot({
  date,
  meal,
  recipe,
  onAddMeal,
  onViewRecipe,
}: MealPlannerMealSlotProps) {
  const { t } = useTranslation()

  return (
    <MealCard
      direction="column"
      align="stretch"
      gap={0}
      planned={Boolean(recipe)}
    >
      <MealLabel justify="space-between" gap={0}>
        {t(`weeklyPlan.meals.${meal}`)}
      </MealLabel>
      {recipe ? (
        <PlannedMealSummary recipe={recipe} onClick={onViewRecipe} />
      ) : (
        <MealPlannerEmptySlot date={date} meal={meal} onAddMeal={onAddMeal} />
      )}
    </MealCard>
  )
}
