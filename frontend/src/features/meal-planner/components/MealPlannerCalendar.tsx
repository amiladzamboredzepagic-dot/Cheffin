import { Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { MealPlannerMonthView } from './MealPlannerMonthView'
import { MealPlannerWeekView } from './MealPlannerWeekView'
import type {
  Meal,
  PlannedMealRecipe,
  PlannedMeals,
  PlannerView,
} from '../mealPlanner.data'
import { CalendarScroll } from '../MealPlannerPage.styles'

interface MealPlannerCalendarProps {
  view: PlannerView
  days: Date[]
  week: Date[]
  selectedDate: Date
  today: Date
  plannedMeals: PlannedMeals
  mealPlanError: boolean
  onAddMeal: (date: Date, meal: Meal) => void
  onViewRecipe: (recipe: PlannedMealRecipe) => void
  onRemoveMeal: (date: Date, meal: Meal, recipe: PlannedMealRecipe) => void
  removingMeal: boolean
  onSelectDate: (date: Date) => void
}

export function MealPlannerCalendar({
  view,
  days,
  week,
  selectedDate,
  today,
  plannedMeals,
  mealPlanError,
  onAddMeal,
  onViewRecipe,
  onRemoveMeal,
  removingMeal,
  onSelectDate,
}: MealPlannerCalendarProps) {
  const { t } = useTranslation()

  return (
    <>
      {mealPlanError && (
        <Alert severity="error">{t('mealPlanner.mealPlanLoadError')}</Alert>
      )}
      <CalendarScroll
        role="region"
        aria-label={t('mealPlanner.calendar')}
        tabIndex={0}
      >
        {view === 'week' ? (
          <MealPlannerWeekView
            days={days}
            today={today}
            plannedMeals={plannedMeals}
            onAddMeal={onAddMeal}
            onViewRecipe={onViewRecipe}
            onRemoveMeal={onRemoveMeal}
            removingMeal={removingMeal}
          />
        ) : (
          <MealPlannerMonthView
            days={days}
            week={week}
            selectedDate={selectedDate}
            today={today}
            plannedMeals={plannedMeals}
            onSelectDate={onSelectDate}
          />
        )}
      </CalendarScroll>
    </>
  )
}
