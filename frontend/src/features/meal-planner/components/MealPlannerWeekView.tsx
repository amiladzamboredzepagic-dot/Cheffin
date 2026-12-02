import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { dateKey } from '../calendarDates'
import { meals, type Meal } from '../mealPlanner.data'
import {
  DayColumn,
  DayHeader,
  DayNumber,
  EmptyMeal,
  MealCard,
  MealLabel,
  PlannerGrid,
} from '../MealPlannerPage.styles'

interface MealPlannerWeekViewProps {
  days: Date[]
  today: Date
}

function MealSlot({ meal }: { meal: Meal }) {
  const { t } = useTranslation()

  return (
    <MealCard direction="column" align="stretch" gap={0}>
      <MealLabel justify="space-between" gap={0}>
        {t(`weeklyPlan.meals.${meal}`)}
      </MealLabel>
      <EmptyMeal direction="column" align="center" justify="center" gap={0.75}>
        <Plus size={18} aria-hidden="true" />
        {t('mealPlanner.emptyMeal')}
      </EmptyMeal>
    </MealCard>
  )
}

export function MealPlannerWeekView({ days, today }: MealPlannerWeekViewProps) {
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
              <MealSlot key={meal} meal={meal} />
            ))}
          </DayColumn>
        )
      })}
    </PlannerGrid>
  )
}
