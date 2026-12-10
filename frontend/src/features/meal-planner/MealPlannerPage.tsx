import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { SectionIntroduction } from '../../components/ui/layout/SectionIntroduction'
import {
  addDays,
  addMonths,
  dateKey,
  monthDates,
  startOfDay,
  weekDates,
} from './calendarDates'
import { MealPlannerMonthView } from './components/MealPlannerMonthView'
import { MealPlannerToolbar } from './components/MealPlannerToolbar'
import { MealPlannerWeekView } from './components/MealPlannerWeekView'
import { MealPickerDialog } from './components/MealPickerDialog'
import type { Meal, MealPlannerRecipe, PlannerView } from './mealPlanner.data'
import { CalendarScroll, PlannerContent } from './MealPlannerPage.styles'

interface MealTarget {
  date: Date
  meal: Meal
}

export function MealPlannerPage() {
  const { t } = useTranslation()
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()))
  const [view, setView] = useState<PlannerView>('week')
  const [today, setToday] = useState(() => startOfDay(new Date()))
  const [mealTarget, setMealTarget] = useState<MealTarget | null>(null)
  const [plannedMeals, setPlannedMeals] = useState<
    Record<string, Partial<Record<Meal, MealPlannerRecipe>>>
  >({})
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = startOfDay(new Date())
      setToday((previous) =>
        dateKey(previous) === dateKey(current) ? previous : current,
      )
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const days =
    view === 'week' ? weekDates(selectedDate) : monthDates(selectedDate)
  const week = weekDates(selectedDate)
  function movePeriod(direction: number) {
    setSelectedDate((date) =>
      view === 'week'
        ? addDays(date, direction * 7)
        : addMonths(date, direction),
    )
  }

  return (
    <PageContainer aria-labelledby="meal-planner-heading">
      <PlannerContent>
        <SectionIntroduction
          eyebrow={t('weeklyPlan.eyebrow')}
          title={`${t('weeklyPlan.headingFirst')} ${t('weeklyPlan.headingSecond')}`}
          titleId="meal-planner-heading"
          titleLevel="h1"
          description={t('weeklyPlan.previewTitle')}
        />
        <MealPlannerToolbar
          view={view}
          selectedDate={selectedDate}
          week={week}
          onMovePeriod={movePeriod}
          onToday={() => setSelectedDate(startOfDay(new Date()))}
          onViewChange={setView}
        />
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
              onAddMeal={(date, meal) => setMealTarget({ date, meal })}
            />
          ) : (
            <MealPlannerMonthView
              days={days}
              week={week}
              selectedDate={selectedDate}
              today={today}
              plannedMeals={plannedMeals}
              onSelectDate={(date) => {
                setSelectedDate(date)
                setView('week')
              }}
            />
          )}
        </CalendarScroll>
      </PlannerContent>
      {mealTarget && (
        <MealPickerDialog
          open
          date={mealTarget.date}
          meal={mealTarget.meal}
          onClose={() => setMealTarget(null)}
          onSelect={(recipe) => {
            const key = dateKey(mealTarget.date)
            setPlannedMeals((current) => ({
              ...current,
              [key]: {
                ...current[key],
                [mealTarget.meal]: recipe,
              },
            }))
            setMealTarget(null)
          }}
        />
      )}
    </PageContainer>
  )
}
