import { Typography } from '@mui/material'
import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { GenericModal } from '../../../components/ui/modals/GenericModal'
import { dateKey } from '../calendarDates'
import {
  meals,
  type Meal,
  type PlannedMealRecipe,
  type PlannedMeals,
} from '../mealPlanner.data'
import type { AiMealPlanSuggestion } from '../hooks/useAiMealPlanMutations'
import { AiMealPlanPreviewCalendar } from './AiMealPlanPreviewCalendar'

interface AiMealPlanPreviewDialogProps {
  open: boolean
  suggestions: AiMealPlanSuggestion[] | null
  week: Date[]
  today: Date
  plannedMeals: PlannedMeals
  applying: boolean
  regenerating: boolean
  regenerableSlots: Set<string>
  regenerationError: 'failed' | 'no-alternative' | null
  applicationError: boolean
  onViewRecipe: (recipe: PlannedMealRecipe) => void
  onRemoveSuggestion: (recipeId: string, date: string, meal: string) => void
  onRegenerate: (date: Date, meal: Meal) => void
  onAddMeal: (date: Date, meal: Meal) => void
  onClose: () => void
  onApply: () => void
}

export function AiMealPlanPreviewDialog({
  open,
  suggestions,
  week,
  today,
  plannedMeals,
  applying,
  regenerating,
  regenerableSlots,
  regenerationError,
  applicationError,
  onViewRecipe,
  onRemoveSuggestion,
  onRegenerate,
  onAddMeal,
  onClose,
  onApply,
}: AiMealPlanPreviewDialogProps) {
  const { t } = useTranslation()
  const suggestionCount = suggestions?.length ?? 0
  const hasEmptySlots = week.some((date) =>
    meals.some((meal) => !plannedMeals[dateKey(date)]?.[meal]),
  )

  return (
    <GenericModal
      open={open}
      onClose={onClose}
      title={t('mealPlanner.aiPlanPreviewTitle')}
      description={t('mealPlanner.aiPlanPreviewDescription')}
      eyebrow={
        <>
          <Sparkles size={13} aria-hidden="true" />
          {t('mealPlanner.aiPlanPreviewEyebrow')}
        </>
      }
      closeLabel={t('common.close')}
      panelSx={{
        width: 'min(96vw, 1120px)',
        maxWidth: 'none',
        height: 'min(94dvh, 960px)',
      }}
      content={
        <Flex direction="column" align="stretch" gap={2}>
          {applicationError && (
            <StatusAlert severity="error">
              {t('mealPlanner.aiPlanApplyError')}
            </StatusAlert>
          )}
          {regenerationError && (
            <StatusAlert
              severity={regenerationError === 'failed' ? 'error' : 'info'}
            >
              {t(
                regenerationError === 'failed'
                  ? 'mealPlanner.aiPlanRegenerateError'
                  : 'mealPlanner.aiPlanNoAlternative',
              )}
            </StatusAlert>
          )}
          <Flex
            justify="space-between"
            sx={{
              px: 2,
              py: 1.5,
              borderRadius: 2,
              color: 'text.recipePrimary',
              backgroundColor: 'background.planner',
            }}
          >
            <Typography variant="body2">
              {t('mealPlanner.aiPlanSuggestionCount', {
                count: suggestionCount,
              })}
            </Typography>
            <Sparkles size={18} aria-hidden="true" />
          </Flex>
          {suggestions && (
            <AiMealPlanPreviewCalendar
              week={week}
              today={today}
              plannedMeals={plannedMeals}
              suggestions={suggestions}
              applying={applying}
              regenerating={regenerating}
              regenerableSlots={regenerableSlots}
              onViewRecipe={onViewRecipe}
              onRemoveSuggestion={onRemoveSuggestion}
              onRegenerate={onRegenerate}
              onAddMeal={onAddMeal}
            />
          )}
          {suggestionCount === 0 && (
            <StatusAlert severity="info">
              {t(
                hasEmptySlots
                  ? 'mealPlanner.aiPlanNoSuggestions'
                  : 'mealPlanner.generateMealPlanNoMeals',
              )}
            </StatusAlert>
          )}
        </Flex>
      }
      footer={
        <Flex justify="flex-end" wrap="wrap" gap={1.5}>
          <ActionButton
            kind="secondary"
            text={t('mealPlanner.aiPlanCancel')}
            disabled={applying || regenerating}
            onClick={onClose}
            sx={{ borderColor: 'primary.main' }}
          />
          <ActionButton
            text={
              applying
                ? t('mealPlanner.applyingMealPlan')
                : t('mealPlanner.aiPlanApply')
            }
            disabled={applying || regenerating || !suggestionCount}
            onClick={onApply}
          />
        </Flex>
      }
    />
  )
}
