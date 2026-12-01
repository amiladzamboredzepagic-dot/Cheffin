import type { Dispatch, SetStateAction } from 'react'
import { Box, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'
import { IngredientScaling } from './IngredientScaling'
import { ServingsSelector } from './ServingsSelector'

interface RecipeIngredientsProps {
  recipe: RecipeDetailsData
  multiplier: number
  setMultiplier: Dispatch<SetStateAction<number>>
}

export function RecipeIngredients({
  recipe,
  multiplier,
  setMultiplier,
}: RecipeIngredientsProps) {
  const { t } = useTranslation()
  const originalServings = recipe.servings
  const canScaleIngredients =
    originalServings !== null &&
    originalServings > 0 &&
    recipe.ingredients.length > 0 &&
    recipe.ingredients.every((item) => item.amount !== undefined)
  const servings = (recipe.servings ?? 1) * multiplier
  return (
    <Box>
      <Stack
        direction="row"
        sx={{
          mb: 2,
          gap: 2,
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <Typography
          component="h2"
          sx={{
            fontFamily: (theme) => theme.typography.fontFamilySerif,
            fontSize: 26,
            color: 'text.label',
          }}
        >
          {t('recipeDetails.ingredientsTitle')}
        </Typography>
        {canScaleIngredients && originalServings !== null && (
          <ServingsSelector
            servings={servings}
            setServings={(update) =>
              setMultiplier((current) => {
                const previous = originalServings * current
                const next =
                  typeof update === 'function' ? update(previous) : update
                return next / originalServings
              })
            }
          />
        )}
      </Stack>
      <IngredientScaling
        ingredients={recipe.ingredients}
        multiplier={multiplier}
        onMultiplierChange={setMultiplier}
      />
    </Box>
  )
}
