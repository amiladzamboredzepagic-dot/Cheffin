import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import type { Meal, PlannedMealRecipe } from '../mealPlanner.data'

interface RemovePlannedMealButtonProps {
  date: Date
  meal: Meal
  recipe: PlannedMealRecipe
  disabled: boolean
  onRemove: (date: Date, meal: Meal, recipe: PlannedMealRecipe) => void
}

export function RemovePlannedMealButton({
  date,
  meal,
  recipe,
  disabled,
  onRemove,
}: RemovePlannedMealButtonProps) {
  const { t } = useTranslation()

  return (
    <ActionButton
      type="button"
      kind="secondary"
      hoverShadow={false}
      text={<Trash2 size={16} aria-hidden="true" />}
      aria-label={t('mealPlanner.removeMeal', { title: recipe.title })}
      title={t('mealPlanner.removeMeal', { title: recipe.title })}
      disabled={disabled}
      size="small"
      sx={(theme) => ({
        position: 'absolute',
        top: 2,
        right: 2,
        zIndex: 1,
        width: 32,
        minWidth: 32,
        height: 32,
        padding: 0,
        borderRadius: 1,
        backgroundColor: theme.palette.background.input,
        color: theme.palette.error.main,
        opacity: 0,
        pointerEvents: 'none',
        transition: 'opacity 120ms ease-in-out',
        '&:hover': {
          backgroundColor: theme.palette.error.light,
          color: theme.palette.error.contrastText,
        },
        '&:focus-visible': {
          opacity: 1,
          outline: `2px solid ${theme.palette.primary.light}`,
        },
      })}
      onClick={() => onRemove(date, meal, recipe)}
    />
  )
}
