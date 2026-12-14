import { useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { GenericModal } from '../../../components/ui/modals/GenericModal'

interface ClearMealPlanDialogProps {
  range: { start: Date; end: Date } | null
  loading: boolean
  error: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ClearMealPlanDialog({
  range,
  loading,
  error,
  onClose,
  onConfirm,
}: ClearMealPlanDialogProps) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const formattedRange = range
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        dateStyle: 'long',
      }).formatRange(range.start, range.end)
    : ''
  const handleClose = () => {
    if (!loading) onClose()
  }

  return (
    <GenericModal
      open={range !== null}
      onClose={handleClose}
      title={t('mealPlanner.clearPlanTitle')}
      description={t('mealPlanner.clearPlanPrompt', { range: formattedRange })}
      closeLabel={t('common.close')}
      content={
        error && (
          <StatusAlert severity="error">
            {t('mealPlanner.clearPlanError')}
          </StatusAlert>
        )
      }
      footer={
        <Flex direction="column" align="stretch" gap={1.5}>
          <ActionButton
            onClick={onConfirm}
            disabled={loading || range === null}
            backgroundColor={theme.palette.error.main}
            textColor={theme.palette.error.contrastText}
            text={
              loading
                ? t('mealPlanner.clearingPlan')
                : t('mealPlanner.clearPlanAction')
            }
            sx={{ width: '100%' }}
          />
          <ActionButton
            type="button"
            kind="secondary"
            onClick={handleClose}
            disabled={loading}
            text={t('recipeCreate.cancelCollection')}
            sx={{ width: '100%', borderColor: 'primary.main' }}
          />
        </Flex>
      }
    />
  )
}
