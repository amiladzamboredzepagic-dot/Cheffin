import { useState } from 'react'
import { Alert, Button, Stack } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { scaleIngredient } from '../ingredientScaling.utils'
import type { RecipeDetailIngredient } from '../recipeDetails.types'
import { IngredientList } from './IngredientList'

interface IngredientScalingProps {
  ingredients: RecipeDetailIngredient[]
  multiplier: number
  onMultiplierChange: (multiplier: number) => void
}

export function IngredientScaling({
  ingredients,
  multiplier,
  onMultiplierChange,
}: IngredientScalingProps) {
  const { t } = useTranslation()
  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([])
  const scaledIngredients = ingredients.map((ingredient) =>
    scaleIngredient(ingredient, multiplier),
  )
  const toggleIngredient = (index: number) => {
    setCheckedIngredients((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    )
  }

  return (
    <>
      {ingredients.length > 0 && (
        <Stack
          direction="row"
          role="group"
          aria-label={t('recipeDetails.scaleIngredients')}
          spacing={1}
          sx={{ mb: 2 }}
        >
          {[1, 2, 3, 4].map((factor) => (
            <Button
              key={factor}
              size="small"
              variant="contained"
              aria-pressed={multiplier === factor}
              onClick={() => onMultiplierChange(factor)}
              sx={{
                py: 1,
                color: multiplier === factor ? 'common.white' : 'success.main',
                bgcolor:
                  multiplier === factor
                    ? 'background.recipeAccentSelected'
                    : 'background.recipeAccent',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor:
                    multiplier === factor
                      ? 'background.recipeAccentSelected'
                      : 'background.recipeAccent',
                  boxShadow: 'none',
                },
              }}
            >
              {factor}x
            </Button>
          ))}
        </Stack>
      )}
      <IngredientList
        ingredients={scaledIngredients.map(({ ingredient }) => ingredient)}
        checkedIngredients={checkedIngredients}
        onToggleIngredient={toggleIngredient}
      />
      {multiplier !== 1 &&
        scaledIngredients.some(({ unscaled }) => unscaled) && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('recipeDetails.unscaledIngredients')}
          </Alert>
        )}
    </>
  )
}
