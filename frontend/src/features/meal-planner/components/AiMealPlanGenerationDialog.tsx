import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { GenericModal } from '../../../components/ui/modals/GenericModal'
import type {
  AiMealPlanPreferenceOptions,
  AiMealPlanPreferences as AiMealPlanPreferencesValue,
} from '../hooks/useAiMealPlanMutations'
import { AiMealPlanPreferences } from './AiMealPlanPreferences'

interface AiMealPlanGenerationDialogProps {
  open: boolean
  preferences: AiMealPlanPreferencesValue
  preferenceOptions: AiMealPlanPreferenceOptions | undefined
  preferenceOptionsLoading: boolean
  preferenceOptionsError: boolean
  generationError: boolean
  generating: boolean
  onPreferencesChange: (preferences: AiMealPlanPreferencesValue) => void
  onClose: () => void
  onGenerate: () => void
}

export function AiMealPlanGenerationDialog({
  open,
  preferences,
  preferenceOptions,
  preferenceOptionsLoading,
  preferenceOptionsError,
  generationError,
  generating,
  onPreferencesChange,
  onClose,
  onGenerate,
}: AiMealPlanGenerationDialogProps) {
  const { t } = useTranslation()

  return (
    <GenericModal
      open={open}
      onClose={onClose}
      title={t('mealPlanner.aiGenerationDialogTitle')}
      description={preferenceOptions?.dialogDescription}
      closeLabel={t('common.close')}
      panelSx={{ width: 'min(94vw, 560px)' }}
      content={
        <Flex direction="column" align="stretch" gap={2}>
          {generationError && (
            <StatusAlert severity="error">
              {t('mealPlanner.generateMealPlanError')}
            </StatusAlert>
          )}
          {preferenceOptionsLoading && !preferenceOptions && (
            <StatusAlert severity="info">{t('common.loading')}</StatusAlert>
          )}
          {preferenceOptionsError && (
            <StatusAlert severity="error">{t('common.loadError')}</StatusAlert>
          )}
          {preferenceOptions && (
            <AiMealPlanPreferences
              preferences={preferences}
              options={preferenceOptions}
              onChange={onPreferencesChange}
              disabled={generating || preferenceOptionsError}
            />
          )}
        </Flex>
      }
      footer={
        <Flex justify="flex-end" wrap="wrap" gap={1.5}>
          <ActionButton
            kind="secondary"
            text={t('mealPlanner.aiGenerationCancel')}
            disabled={generating}
            onClick={onClose}
          />
          <ActionButton
            text={t(
              generating
                ? 'mealPlanner.generatingMealPlan'
                : 'mealPlanner.aiGenerationAction',
            )}
            disabled={
              generating ||
              preferenceOptionsLoading ||
              preferenceOptionsError ||
              !preferenceOptions
            }
            onClick={onGenerate}
          />
        </Flex>
      }
    />
  )
}
