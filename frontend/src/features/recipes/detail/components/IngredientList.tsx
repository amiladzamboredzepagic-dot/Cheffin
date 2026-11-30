import { Alert, Checkbox, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailIngredient } from '../recipeDetails.types'

interface IngredientListProps {
  ingredients: RecipeDetailIngredient[]
  servings: number
  originalServings: number | null
  checkedIngredients: number[]
  onToggleIngredient: (index: number) => void
}

function formatAmount(amount: number): string {
  return Number.isInteger(amount)
    ? String(amount)
    : String(Number(amount.toFixed(2)))
}

export function IngredientList({
  ingredients,
  servings,
  originalServings,
  checkedIngredients,
  onToggleIngredient,
}: IngredientListProps) {
  const { t } = useTranslation()

  if (ingredients.length === 0) {
    return (
      <Alert severity="info" sx={{ my: 1 }}>
        {t('recipeDetails.ingredientsUnavailable')}
      </Alert>
    )
  }

  return (
    <Stack>
      {ingredients.map((ingredient, index) => {
        const checked = checkedIngredients.includes(index)

        return (
          <Stack
            key={ingredient.id}
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              minHeight: 39,
              '& .MuiCheckbox-root': { p: 0.5 },
            }}
          >
            <Checkbox
              checked={checked}
              onChange={() => onToggleIngredient(index)}
              size="small"
              slotProps={{ input: { 'aria-label': ingredient.name } }}
            />
            {ingredient.amount !== undefined && (
              <Typography
                sx={{
                  width: 78,
                  flexShrink: 0,
                  color: 'text.label',
                  fontSize: 'caption.fontSize',
                  textDecoration: checked ? 'line-through' : 'none',
                }}
              >
                {formatAmount(
                  (ingredient.amount * servings) /
                    (originalServings ?? servings),
                )}{' '}
                {ingredient.unit}
              </Typography>
            )}
            <Typography
              sx={{
                color: 'text.primary',
                fontSize: 'body2.fontSize',
                textDecoration: checked ? 'line-through' : 'none',
              }}
            >
              {ingredient.name}
            </Typography>
          </Stack>
        )
      })}
    </Stack>
  )
}
