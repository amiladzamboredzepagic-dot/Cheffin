import { useTranslation } from 'react-i18next'
import { dateKey } from '../calendarDates'
import {
  meals,
  type Meal,
  type PlannedMealRecipe,
  type PlannedMeals,
} from '../mealPlanner.data'
import {
  DayMeals,
  DayHeader,
  DayNumber,
  DayRow,
  PlannerGrid,
} from '../MealPlannerPage.styles'
import { MealPlannerMealSlot } from './MealPlannerMealSlot'

interface MealPlannerWeekViewProps {
  days: Date[]
  today: Date
  plannedMeals: PlannedMeals
  onAddMeal: (date: Date, meal: Meal) => void
  onViewRecipe: (recipe: PlannedMealRecipe) => void
  onRemoveMeal: (date: Date, meal: Meal, recipe: PlannedMealRecipe) => void
  removingMeal: boolean
  previewMode?: boolean
  suggestedSlots?: Set<string>
  regenerableSlots?: Set<string>
  onRegenerate?: (date: Date, meal: Meal) => void
  regenerating?: boolean
}

export function MealPlannerWeekView({
  days,
  today,
  plannedMeals,
  onAddMeal,
  onViewRecipe,
  onRemoveMeal,
  removingMeal,
  previewMode = false,
  suggestedSlots,
  regenerableSlots,
  onRegenerate,
  regenerating,
}: MealPlannerWeekViewProps) {
  const { t, i18n } = useTranslation()
  const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    weekday: 'long',
  })
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    month: 'long',
  })
  const fullDate = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'full',
  })

  return (
    <PlannerGrid role="list">
      {days.map((date) => {
        const dayMeals = plannedMeals[dateKey(date)] ?? {}
        const isToday = dateKey(date) === dateKey(today)
        return (
          <DayRow
            key={dateKey(date)}
            role="listitem"
            aria-label={fullDate.format(date)}
          >
            <DayHeader
              justify="space-between"
              gap={0.5}
              selected={isToday}
              aria-current={isToday ? 'date' : undefined}
            >
              <div>
                <div>{weekday.format(date)}</div>
                <small>
                  {isToday ? t('mealPlanner.today') : month.format(date)}
                </small>
              </div>
              <DayNumber>{date.getDate()}</DayNumber>
            </DayHeader>
            <DayMeals>
              {meals.map((meal) => (
                <MealPlannerMealSlot
                  key={meal}
                  date={date}
                  meal={meal}
                  recipe={dayMeals[meal]}
                  onAddMeal={onAddMeal}
                  onViewRecipe={onViewRecipe}
                  onRemoveMeal={onRemoveMeal}
                  removing={removingMeal}
                  previewMode={previewMode}
                  suggested={suggestedSlots?.has(`${dateKey(date)}:${meal}`)}
                  canRegenerate={regenerableSlots?.has(
                    `${dateKey(date)}:${meal}`,
                  )}
                  onRegenerate={onRegenerate}
                  regenerating={regenerating}
                />
              ))}
            </DayMeals>
          </DayRow>
        )
      })}
    </PlannerGrid>
  )
}
