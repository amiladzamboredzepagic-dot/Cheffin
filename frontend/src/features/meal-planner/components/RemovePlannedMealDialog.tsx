import { useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { Flex } from '../../../components/ui/layout/Flex'
import { GenericModal } from '../../../components/ui/modals/GenericModal'
import type { Meal, PlannedMealRecipe } from '../mealPlanner.data'

interface RemovePlannedMealDialogProps {
  recipe: PlannedMealRecipe | null
  meal: Meal | null
  date: Date | null
  loading: boolean
  error: boolean
  onClose: () => void
  onConfirm: () => void
}

export function RemovePlannedMealDialog({
  recipe,
  meal,
  date,
  loading,
  error,
  onClose,
  onConfirm,
}: RemovePlannedMealDialogProps) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const handleClose = () => {
    if (!loading) onClose()
  }
  const formattedDate = date
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        dateStyle: 'long',
      }).format(date)
    : ''

  return (
    <GenericModal
      open={recipe !== null}
      onClose={handleClose}
      title={t('mealPlanner.removeMealTitle')}
      description={t('mealPlanner.removeMealPrompt', {
        title: recipe?.title ?? '',
        meal: meal ? t(`weeklyPlan.meals.${meal}`) : '',
        date: formattedDate,
      })}
      closeLabel={t('common.close')}
      content={
        error && (
          <StatusAlert severity="error">
            {t('mealPlanner.removeMealError')}
          </StatusAlert>
        )
      }
      footer={
        <Flex direction="column" align="stretch" gap={1.5}>
          <ActionButton
            onClick={onConfirm}
            disabled={loading || recipe === null}
            backgroundColor={theme.palette.error.main}
            textColor={theme.palette.error.contrastText}
            text={
              loading
                ? t('mealPlanner.removingMeal')
                : t('mealPlanner.removeMealAction')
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
