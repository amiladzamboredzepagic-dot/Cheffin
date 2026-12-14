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
import { useRemoveMealFromPlanMutation } from './useRemoveMealFromPlanMutation'
import { useMyMealPlanQuery } from './useMyMealPlanQuery'
import { useClearMealPlanMutation } from './useClearMealPlanMutation'
import type {
  Meal,
  MealPlannerRecipe,
  PlannedMealRecipe,
  PlannedMeals,
  PlannerView,
} from '../mealPlanner.data'

interface MealTarget {
  date: Date
  meal: Meal
}

interface MealRemovalTarget {
  date: Date
  meal: Meal
  recipe: PlannedMealRecipe
}

export function useMealPlannerPage() {
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()))
  const [view, setView] = useState<PlannerView>('week')
  const [today, setToday] = useState(() => startOfDay(new Date()))
  const [mealTarget, setMealTarget] = useState<MealTarget | null>(null)
  const [mealToRemove, setMealToRemove] = useState<MealRemovalTarget | null>(
    null,
  )
  const [addMealError, setAddMealError] = useState(false)
  const [removeMealError, setRemoveMealError] = useState(false)
  const [clearRange, setClearRange] = useState<{
    start: Date
    end: Date
  } | null>(null)
  const [clearPlanError, setClearPlanError] = useState(false)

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
  const {
    plannedMeals: planEntries,
    error: mealPlanError,
    loading: loadingMealPlan,
  } = useMyMealPlanQuery(startDate, endDate)
  const { addMealToPlan } = useAddMealToPlanMutation()
  const { removeMealFromPlan, loading: removingMeal } =
    useRemoveMealFromPlanMutation()
  const { clearMealPlan, loading: clearingPlan } = useClearMealPlanMutation()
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

  function requestMealRemoval(
    date: Date,
    meal: Meal,
    recipe: PlannedMealRecipe,
  ) {
    setRemoveMealError(false)
    setMealToRemove({ date, meal, recipe })
  }

  function closeMealRemoval() {
    if (removingMeal) return
    setMealToRemove(null)
    setRemoveMealError(false)
  }

  async function confirmMealRemoval() {
    if (!mealToRemove) return
    setRemoveMealError(false)
    try {
      await removeMealFromPlan(dateKey(mealToRemove.date), mealToRemove.meal)
      setMealToRemove(null)
    } catch (error) {
      console.error('Failed to remove meal from plan:', error)
      setRemoveMealError(true)
    }
  }

  function requestClearPlan() {
    setClearPlanError(false)
    setClearRange({
      start: days[0] ?? selectedDate,
      end: days[days.length - 1] ?? selectedDate,
    })
  }

  function closeClearPlan() {
    if (clearingPlan) return
    setClearRange(null)
    setClearPlanError(false)
  }

  async function confirmClearPlan() {
    if (!clearRange || clearingPlan) return
    setClearPlanError(false)
    try {
      await clearMealPlan(dateKey(clearRange.start), dateKey(clearRange.end))
      setClearRange(null)
    } catch (error) {
      console.error('Failed to clear meal plan:', error)
      setClearPlanError(true)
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
    mealToRemove,
    addMealError,
    removeMealError,
    removingMeal,
    clearRange,
    clearPlanError,
    clearingPlan,
    canClearPlan: !loadingMealPlan && !mealPlanError && planEntries.length > 0,
    movePeriod,
    goToToday: () => setSelectedDate(startOfDay(new Date())),
    changeView: setView,
    openMealPicker,
    closeMealPicker,
    selectCalendarDate,
    selectRecipe,
    requestMealRemoval,
    closeMealRemoval,
    confirmMealRemoval,
    requestClearPlan,
    closeClearPlan,
    confirmClearPlan,
  }
}
