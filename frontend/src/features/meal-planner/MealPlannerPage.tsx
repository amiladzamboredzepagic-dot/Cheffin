import { Alert } from '@mui/material'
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
import { useAddMealToPlanMutation } from './hooks/useAddMealToPlanMutation'
import { useMyMealPlanQuery } from './hooks/useMyMealPlanQuery'
import type {
  Meal,
  MealPlannerRecipe,
  PlannedMealRecipe,
  PlannerView,
} from './mealPlanner.data'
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
  const [addMealError, setAddMealError] = useState(false)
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
  const startDate = dateKey(days[0] ?? selectedDate)
  const endDate = dateKey(days[days.length - 1] ?? selectedDate)
  const { plannedMeals: planEntries, error: mealPlanError } =
    useMyMealPlanQuery(startDate, endDate)
  const { addMealToPlan } = useAddMealToPlanMutation()
  const plannedMeals: Record<
    string,
    Partial<Record<Meal, PlannedMealRecipe>>
  > = {}
  for (const entry of planEntries) {
    plannedMeals[entry.date] = {
      ...plannedMeals[entry.date],
      [entry.meal]: entry.recipe,
    }
  }

  async function handleSelectRecipe(recipe: MealPlannerRecipe) {
    const target = mealTarget
    if (!target) return
    setAddMealError(false)
    try {
      await addMealToPlan(dateKey(target.date), target.meal, recipe.id)
      setMealTarget(null)
    } catch (error) {
      console.error('Failed to add meal to plan:', error)
      setAddMealError(true)
    }
  }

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
              onAddMeal={(date, meal) => {
                setAddMealError(false)
                setMealTarget({ date, meal })
              }}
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
          selectionError={addMealError}
          onClose={() => {
            setMealTarget(null)
            setAddMealError(false)
          }}
          onSelect={handleSelectRecipe}
        />
      )}
    </PageContainer>
  )
}
