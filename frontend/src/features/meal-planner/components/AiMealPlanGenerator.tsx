import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import type {
  Meal,
  MealPlannerRecipe,
  PlannedMealRecipe,
  PlannedMeals,
} from '../mealPlanner.data'
import { AiMealPlanPreviewDialog } from './AiMealPlanPreviewDialog'
import { useAiMealPlanGenerator } from '../hooks/useAiMealPlanGenerator'
import { MealPickerDialog } from './MealPickerDialog'
import { AiMealPlanGenerationDialog } from './AiMealPlanGenerationDialog'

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
  const [generationDialogOpen, setGenerationDialogOpen] = useState(false)
  const [manualMealTarget, setManualMealTarget] = useState<{
    date: Date
    meal: Meal
  } | null>(null)
  const {
    preferences,
    setPreferences,
    preferenceOptions,
    preferenceOptionsLoading,
    preferenceOptionsError,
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
    addManualSuggestion,
    regenerateSuggestion,
    closePreview,
  } = useAiMealPlanGenerator(week)

  function handleManualRecipeSelect(recipe: MealPlannerRecipe) {
    if (!manualMealTarget) return
    addManualSuggestion(manualMealTarget.date, manualMealTarget.meal, recipe)
    setManualMealTarget(null)
  }

  async function generatePlanFromDialog() {
    if (await handleGenerate()) setGenerationDialogOpen(false)
  }

  return (
    <Flex direction="column" align="flex-start" gap={0} sx={{ minWidth: 0 }}>
      <ActionButton
        type="button"
        kind="secondary"
        onClick={() => setGenerationDialogOpen(true)}
        disabled={previewLoading || applyLoading}
        aria-label={t('mealPlanner.generateMealPlan')}
        sx={{ px: '19px', gap: '9px', height: { xs: 40, sm: 46 } }}
        text={
          <>
            <Sparkles size={18} aria-hidden="true" />
            {t(
              previewLoading
                ? 'mealPlanner.generatingMealPlan'
                : 'mealPlanner.generateMealPlan',
            )}
          </>
        }
      />
      {generatedMealCount !== null && generatedMealCount > 0 && (
        <StatusAlert severity="success" sx={{ mt: 1 }}>
          {t('mealPlanner.generateMealPlanSuccess', {
            count: generatedMealCount,
          })}
        </StatusAlert>
      )}
      <AiMealPlanGenerationDialog
        open={generationDialogOpen}
        preferences={preferences}
        preferenceOptions={preferenceOptions}
        preferenceOptionsLoading={preferenceOptionsLoading}
        preferenceOptionsError={Boolean(preferenceOptionsError)}
        generationError={generationError}
        generating={previewLoading}
        onPreferencesChange={setPreferences}
        onClose={() => {
          if (!previewLoading) setGenerationDialogOpen(false)
        }}
        onGenerate={() => void generatePlanFromDialog()}
      />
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
        onAddMeal={(date, meal) => setManualMealTarget({ date, meal })}
        onClose={closePreview}
        onApply={() => void handleApply()}
      />
      {manualMealTarget && (
        <MealPickerDialog
          open
          date={manualMealTarget.date}
          meal={manualMealTarget.meal}
          selectionError={false}
          onClose={() => setManualMealTarget(null)}
          onSelect={handleManualRecipeSelect}
        />
      )}
    </Flex>
  )
}
