import { useState, type Dispatch, type SetStateAction } from 'react'
import { Box, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'
import { IngredientList } from './IngredientList'
import { ServingsSelector } from './ServingsSelector'

interface RecipeIngredientsProps {
  recipe: RecipeDetailsData
  servings: number
  setServings: Dispatch<SetStateAction<number>>
}

export function RecipeIngredients({
  recipe,
  servings,
  setServings,
}: RecipeIngredientsProps) {
  const { t } = useTranslation()
  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([])
  const canScaleIngredients =
    recipe.servings !== null &&
    recipe.servings > 0 &&
    recipe.ingredients.length > 0 &&
    recipe.ingredients.every((item) => item.amount !== undefined)
  const toggleIngredient = (index: number) => {
    setCheckedIngredients((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    )
  }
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
        {canScaleIngredients && (
          <ServingsSelector servings={servings} setServings={setServings} />
        )}
      </Stack>
      <IngredientList
        ingredients={recipe.ingredients}
        servings={servings}
        originalServings={recipe.servings}
        checkedIngredients={checkedIngredients}
        onToggleIngredient={toggleIngredient}
      />
    </Box>
  )
}
