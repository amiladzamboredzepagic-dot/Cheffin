import { useEffect, useState } from 'react'
import {
  addDays,
  addMonths,
  dateKey,
  monthDates,
  startOfDay,
  weekDates,
} from '../calendarDates'
import { useAddMealToPlanMutation } from './useAddMealToPlanMutation'
import { useMyMealPlanQuery } from './useMyMealPlanQuery'
import type {
  Meal,
  MealPlannerRecipe,
  PlannedMeals,
  PlannerView,
} from '../mealPlanner.data'

interface MealTarget {
  date: Date
  meal: Meal
}

export function useMealPlannerPage() {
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
  const plannedMeals: PlannedMeals = {}

  for (const entry of planEntries) {
    plannedMeals[entry.date] = {
      ...plannedMeals[entry.date],
      [entry.meal]: entry.recipe,
    }
  }

  function movePeriod(direction: number) {
    setSelectedDate((date) =>
      view === 'week'
        ? addDays(date, direction * 7)
        : addMonths(date, direction),
    )
  }

  async function selectRecipe(recipe: MealPlannerRecipe) {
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

  function openMealPicker(date: Date, meal: Meal) {
    setAddMealError(false)
    setMealTarget({ date, meal })
  }

  function closeMealPicker() {
    setMealTarget(null)
    setAddMealError(false)
  }

  function selectCalendarDate(date: Date) {
    setSelectedDate(date)
    setView('week')
  }

  return {
    selectedDate,
    view,
    today,
    days,
    week,
    plannedMeals,
    mealPlanError,
    mealTarget,
    addMealError,
    movePeriod,
    goToToday: () => setSelectedDate(startOfDay(new Date())),
    changeView: setView,
    openMealPicker,
    closeMealPicker,
    selectCalendarDate,
    selectRecipe,
  }
}
