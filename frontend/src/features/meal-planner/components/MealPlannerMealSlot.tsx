import { Chip } from '@mui/material'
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
  previewMode?: boolean
  suggested?: boolean
  canRegenerate?: boolean
  onRegenerate?: (date: Date, meal: Meal) => void
  regenerating?: boolean
}

export function MealPlannerMealSlot({
  date,
  meal,
  recipe,
  onAddMeal,
  onViewRecipe,
  onRemoveMeal,
  removing,
  previewMode = false,
  suggested = false,
  canRegenerate = false,
  onRegenerate,
  regenerating = false,
}: MealPlannerMealSlotProps) {
  const { t } = useTranslation()

  return (
    <MealCard
      direction="column"
      align="stretch"
      gap={0}
      planned={Boolean(recipe)}
      suggested={suggested}
    >
      <MealLabel justify="space-between" gap={0.5}>
        {t(`weeklyPlan.meals.${meal}`)}
        {suggested && (
          <Chip
            size="small"
            label={t('mealPlanner.aiSuggestedBadge')}
            sx={{
              height: 18,
              color: 'primary.dark',
              backgroundColor: 'background.planner',
              fontSize: 9,
              fontWeight: 600,
              '& .MuiChip-label': { px: 0.75 },
            }}
          />
        )}
      </MealLabel>
      {recipe ? (
        <PlannedMealActions>
          <PlannedMealSummary recipe={recipe} onClick={onViewRecipe} />
          {(!previewMode || suggested) && (
            <RemovePlannedMealButton
              date={date}
              meal={meal}
              recipe={recipe}
              disabled={removing}
              onRemove={onRemoveMeal}
            />
          )}
        </PlannedMealActions>
      ) : (
        <MealPlannerEmptySlot
          date={date}
          meal={meal}
          onAddMeal={onAddMeal}
          readOnly={previewMode}
          canAddManually={previewMode && canRegenerate}
          onRegenerate={canRegenerate ? onRegenerate : undefined}
          regenerating={regenerating}
        />
      )}
    </MealCard>
  )
}
