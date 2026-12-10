import { useTranslation } from 'react-i18next'
import type { Meal, MealPlannerRecipe } from '../mealPlanner.data'
import { MealCard, MealLabel } from '../MealPlannerPage.styles'
import { MealPlannerEmptySlot } from './MealPlannerEmptySlot'
import { PlannedMealSummary } from './PlannedMealSummary'

interface MealPlannerMealSlotProps {
  date: Date
  meal: Meal
  recipe?: MealPlannerRecipe
  onAddMeal: (date: Date, meal: Meal) => void
}

export function MealPlannerMealSlot({
  date,
  meal,
  recipe,
  onAddMeal,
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
        <PlannedMealSummary recipe={recipe} />
      ) : (
        <MealPlannerEmptySlot date={date} meal={meal} onAddMeal={onAddMeal} />
      )}
    </MealCard>
  )
}
