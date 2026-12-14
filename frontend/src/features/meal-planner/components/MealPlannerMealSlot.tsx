import { useTranslation } from 'react-i18next'
import type { Meal, PlannedMealRecipe } from '../mealPlanner.data'
import {
  MealCard,
  MealLabel,
  PlannedMealActions,
} from '../MealPlannerPage.styles'
import { MealPlannerEmptySlot } from './MealPlannerEmptySlot'
import { RemovePlannedMealButton } from './RemovePlannedMealButton'
import { PlannedMealSummary } from './PlannedMealSummary'

interface MealPlannerMealSlotProps {
  date: Date
  meal: Meal
  recipe?: PlannedMealRecipe
  onAddMeal: (date: Date, meal: Meal) => void
  onViewRecipe: (recipe: PlannedMealRecipe) => void
  onRemoveMeal: (date: Date, meal: Meal, recipe: PlannedMealRecipe) => void
  removing: boolean
}

export function MealPlannerMealSlot({
  date,
  meal,
  recipe,
  onAddMeal,
  onViewRecipe,
  onRemoveMeal,
  removing,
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
        <PlannedMealActions>
          <PlannedMealSummary recipe={recipe} onClick={onViewRecipe} />
          <RemovePlannedMealButton
            date={date}
            meal={meal}
            recipe={recipe}
            disabled={removing}
            onRemove={onRemoveMeal}
          />
        </PlannedMealActions>
      ) : (
        <MealPlannerEmptySlot date={date} meal={meal} onAddMeal={onAddMeal} />
      )}
    </MealCard>
  )
}
