import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { PlannerButton } from '../MealPlannerPage.styles'
import { dateKey } from '../calendarDates'
import { useGenerateAiMealPlanMutation } from '../hooks/useGenerateAiMealPlanMutation'

interface AiMealPlanGeneratorProps {
  week: Date[]
}

export function AiMealPlanGenerator({ week }: AiMealPlanGeneratorProps) {
  const { t } = useTranslation()
  const [generationError, setGenerationError] = useState(false)
  const [generatedMealCount, setGeneratedMealCount] = useState<number | null>(
    null,
  )
  const { generateAiMealPlan, loading } = useGenerateAiMealPlanMutation()

  async function handleGenerate() {
    setGenerationError(false)
    setGeneratedMealCount(null)
    try {
      setGeneratedMealCount(
        await generateAiMealPlan(dateKey(week[0]), dateKey(week[6])),
      )
    } catch (error) {
      console.error('Failed to generate an AI meal plan:', error)
      setGenerationError(true)
    }
  }

  return (
    <div>
      <PlannerButton
        type="button"
        onClick={() => void handleGenerate()}
        disabled={loading}
        aria-label={t('mealPlanner.generateMealPlan')}
      >
        <Sparkles size={16} aria-hidden="true" />
        {t(
          loading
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
    </div>
  )
}
