import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { PlannerButton } from '../MealPlannerPage.styles'
import { dateKey } from '../calendarDates'
import type { PlannedMealRecipe, PlannedMeals } from '../mealPlanner.data'
import { AiMealPlanPreviewDialog } from './AiMealPlanPreviewDialog'
import {
  useAiMealPlanMutations,
  type AiMealPlanSuggestion,
} from '../hooks/useAiMealPlanMutations'

interface AiMealPlanGeneratorProps {
  week: Date[]
  today: Date
  plannedMeals: PlannedMeals
  onViewRecipe: (recipe: PlannedMealRecipe) => void
}

export function AiMealPlanGenerator({
  week,
  today,
  plannedMeals,
  onViewRecipe,
}: AiMealPlanGeneratorProps) {
  const { t } = useTranslation()
  const [generationError, setGenerationError] = useState(false)
  const [applicationError, setApplicationError] = useState(false)
  const [suggestions, setSuggestions] = useState<AiMealPlanSuggestion[] | null>(
    null,
  )
  const [previewWeek, setPreviewWeek] = useState<{
    startDate: string
    endDate: string
  } | null>(null)
  const [generatedMealCount, setGeneratedMealCount] = useState<number | null>(
    null,
  )
  const { previewAiMealPlan, applyAiMealPlan, previewLoading, applyLoading } =
    useAiMealPlanMutations()

  async function handleGenerate() {
    setGenerationError(false)
    setApplicationError(false)
    setGeneratedMealCount(null)
    try {
      const startDate = dateKey(week[0])
      const endDate = dateKey(week[6])
      const result = await previewAiMealPlan(startDate, endDate)
      setGeneratedMealCount(result.length === 0 ? 0 : null)
      setPreviewWeek({ startDate, endDate })
      setSuggestions(result.length === 0 ? null : result)
    } catch (error) {
      console.error('Failed to generate an AI meal plan:', error)
      setGenerationError(true)
    }
  }

  async function handleApply() {
    if (!previewWeek || !suggestions?.length) return
    setApplicationError(false)
    try {
      const addedCount = await applyAiMealPlan(
        previewWeek.startDate,
        previewWeek.endDate,
        suggestions.map(({ date, meal, recipeId }) => ({
          date,
          meal,
          recipeId,
        })),
      )
      setSuggestions(null)
      setGeneratedMealCount(addedCount)
    } catch (error) {
      console.error('Failed to apply the AI meal plan:', error)
      setApplicationError(true)
    }
  }

  function removeSuggestion(recipeId: string, date: string, meal: string) {
    setSuggestions(
      (current) =>
        current?.filter(
          (suggestion) =>
            suggestion.recipeId !== recipeId ||
            suggestion.date !== date ||
            suggestion.meal !== meal,
        ) ?? null,
    )
  }

  return (
    <Flex direction="column" align="flex-start" gap={0} sx={{ mb: 3 }}>
      <PlannerButton
        type="button"
        onClick={() => void handleGenerate()}
        disabled={previewLoading || applyLoading}
        aria-label={t('mealPlanner.generateMealPlan')}
      >
        <Sparkles size={16} aria-hidden="true" />
        {t(
          previewLoading
            ? 'mealPlanner.generatingMealPlan'
            : 'mealPlanner.generateMealPlan',
        )}
      </PlannerButton>
      {generationError && (
        <StatusAlert severity="error" sx={{ mt: 1 }}>
          {t('mealPlanner.generateMealPlanError')}
        </StatusAlert>
      )}
      {generatedMealCount !== null && (
        <StatusAlert
          severity={generatedMealCount > 0 ? 'success' : 'info'}
          sx={{ mt: 1 }}
        >
          {generatedMealCount > 0
            ? t('mealPlanner.generateMealPlanSuccess', {
                count: generatedMealCount,
              })
            : t('mealPlanner.generateMealPlanNoMeals')}
        </StatusAlert>
      )}
      <AiMealPlanPreviewDialog
        open={suggestions !== null}
        suggestions={suggestions}
        week={week}
        today={today}
        plannedMeals={plannedMeals}
        applying={applyLoading}
        applicationError={applicationError}
        onViewRecipe={onViewRecipe}
        onRemoveSuggestion={removeSuggestion}
        onClose={() => {
          if (!applyLoading) {
            setSuggestions(null)
            setApplicationError(false)
          }
        }}
        onApply={() => void handleApply()}
      />
    </Flex>
  )
}
