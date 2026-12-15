import { useTranslation } from 'react-i18next'
import { CalendarScroll } from '../MealPlannerPage.styles'
import { dateKey } from '../calendarDates'
import type { Meal, PlannedMealRecipe, PlannedMeals } from '../mealPlanner.data'
import type { AiMealPlanSuggestion } from '../hooks/useAiMealPlanMutations'
import { MealPlannerWeekView } from './MealPlannerWeekView'

interface AiMealPlanPreviewCalendarProps {
  week: Date[]
  today: Date
  plannedMeals: PlannedMeals
  suggestions: AiMealPlanSuggestion[]
  applying: boolean
  regenerating: boolean
  regenerableSlots: Set<string>
  onViewRecipe: (recipe: PlannedMealRecipe) => void
  onRemoveSuggestion: (recipeId: string, date: string, meal: string) => void
  onRegenerate: (date: Date, meal: Meal) => void
  onAddMeal: (date: Date, meal: Meal) => void
}

export function AiMealPlanPreviewCalendar({
  week,
  today,
  plannedMeals,
  suggestions,
  applying,
  regenerating,
  regenerableSlots,
  onViewRecipe,
  onRemoveSuggestion,
  onRegenerate,
  onAddMeal,
}: AiMealPlanPreviewCalendarProps) {
  const { t } = useTranslation()
  const previewMeals: PlannedMeals = { ...plannedMeals }
  for (const suggestion of suggestions) {
    previewMeals[suggestion.date] = {
      ...previewMeals[suggestion.date],
      [suggestion.meal]: {
        id: suggestion.recipeId,
        title: suggestion.recipeTitle,
        prepTimeMinutes: suggestion.prepTimeMinutes,
        servings: suggestion.servings,
        imageUrl: suggestion.imageUrl,
        photoContentType: null,
        photoBase64: null,
      },
    }
  }
  const suggestedSlots = new Set(
    suggestions.map(({ date, meal }) => `${date}:${meal}`),
  )

  return (
    <CalendarScroll
      role="region"
      aria-label={t('mealPlanner.calendar')}
      tabIndex={0}
    >
      <MealPlannerWeekView
        days={week}
        today={today}
        plannedMeals={previewMeals}
        onAddMeal={onAddMeal}
        onViewRecipe={onViewRecipe}
        onRemoveMeal={(date, meal, recipe) =>
          onRemoveSuggestion(recipe.id, dateKey(date), meal)
        }
        removingMeal={applying || regenerating}
        previewMode
        suggestedSlots={suggestedSlots}
        regenerableSlots={regenerableSlots}
        onRegenerate={onRegenerate}
        regenerating={applying || regenerating}
      />
    </CalendarScroll>
  )
}
