import { useTranslation } from 'react-i18next'
import { dateKey } from '../calendarDates'
import { meals, type Meal, type PlannedMealRecipe } from '../mealPlanner.data'
import {
  DayColumn,
  DayHeader,
  DayNumber,
  PlannerGrid,
} from '../MealPlannerPage.styles'
import { MealPlannerMealSlot } from './MealPlannerMealSlot'

interface MealPlannerWeekViewProps {
  days: Date[]
  today: Date
  plannedMeals: Record<string, Partial<Record<Meal, PlannedMealRecipe>>>
  onAddMeal: (date: Date, meal: Meal) => void
}

export function MealPlannerWeekView({
  days,
  today,
  plannedMeals,
  onAddMeal,
}: MealPlannerWeekViewProps) {
  const { t, i18n } = useTranslation()
  const weekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    weekday: 'long',
  })
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    month: 'long',
  })

  return (
    <PlannerGrid>
      {days.map((date) => {
        const dayMeals = plannedMeals[dateKey(date)] ?? {}
        const isToday = dateKey(date) === dateKey(today)
        return (
          <DayColumn key={dateKey(date)}>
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
            {meals.map((meal) => (
              <MealPlannerMealSlot
                key={meal}
                date={date}
                meal={meal}
                recipe={dayMeals[meal]}
                onAddMeal={onAddMeal}
              />
            ))}
          </DayColumn>
        )
      })}
    </PlannerGrid>
  )
}
