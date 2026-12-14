import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { PlannerButton } from '../MealPlannerPage.styles'
import type { PlannedMealRecipe, PlannedMeals } from '../mealPlanner.data'
import { AiMealPlanPreviewDialog } from './AiMealPlanPreviewDialog'
import { useAiMealPlanGenerator } from '../hooks/useAiMealPlanGenerator'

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
  const {
    generationError,
    applicationError,
    regenerationError,
    removedSuggestions,
    suggestions,
    generatedMealCount,
    previewLoading,
    applyLoading,
    handleGenerate,
    handleApply,
    removeSuggestion,
    regenerateSuggestion,
    closePreview,
  } = useAiMealPlanGenerator(week)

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
        regenerating={previewLoading}
        regenerableSlots={new Set(Object.keys(removedSuggestions))}
        regenerationError={regenerationError}
        applicationError={applicationError}
        onViewRecipe={onViewRecipe}
        onRemoveSuggestion={removeSuggestion}
        onRegenerate={(date, meal) => void regenerateSuggestion(date, meal)}
        onClose={closePreview}
        onApply={() => void handleApply()}
      />
    </Flex>
  )
}
