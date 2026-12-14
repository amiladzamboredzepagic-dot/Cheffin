import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Meal } from '../mealPlanner.data'
import { AddMealButton, EmptyMeal } from '../MealPlannerPage.styles'

interface MealPlannerEmptySlotProps {
  date: Date
  meal: Meal
  onAddMeal: (date: Date, meal: Meal) => void
  readOnly?: boolean
}

export function MealPlannerEmptySlot({
  date,
  meal,
  onAddMeal,
  readOnly = false,
}: MealPlannerEmptySlotProps) {
  const { t, i18n } = useTranslation()
  const mealLabel = t(`weeklyPlan.meals.${meal}`)
  const dateLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'full',
  }).format(date)

  return (
    <EmptyMeal direction="column" align="center" justify="center" gap={0.75}>
      {readOnly ? (
        <span>{t('mealPlanner.emptyMeal')}</span>
      ) : (
        <AddMealButton
          type="button"
          aria-label={t('mealPlanner.addMealFor', {
            meal: mealLabel,
            date: dateLabel,
          })}
          onClick={() => onAddMeal(date, meal)}
        >
          <Plus size={18} aria-hidden="true" />
          {t('mealPlanner.addMeal')}
        </AddMealButton>
      )}
    </EmptyMeal>
  )
}
