import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeNutrition } from '../../recipes.graphql'

interface RecipeNutritionValuesProps {
  nutrition: RecipeNutrition
  numberFormat: Intl.NumberFormat
}

export function RecipeNutritionValues({
  nutrition,
  numberFormat,
}: RecipeNutritionValuesProps) {
  const { t } = useTranslation()
  const nutrients = [
    {
      label: t('recipeDetails.nutritionCalories'),
      value: nutrition.caloriesKcal,
      unit: 'kcal',
    },
    {
      label: t('recipeDetails.nutritionProtein'),
      value: nutrition.proteinG,
      unit: 'g',
    },
    {
      label: t('recipeDetails.nutritionCarbohydrates'),
      value: nutrition.carbohydratesG,
      unit: 'g',
    },
    {
      label: t('recipeDetails.nutritionFiber'),
      value: nutrition.fiberG,
      unit: 'g',
    },
    {
      label: t('recipeDetails.nutritionFat'),
      value: nutrition.fatG,
      unit: 'g',
    },
    {
      label: t('recipeDetails.nutritionSodium'),
      value: nutrition.sodiumMg,
      unit: 'mg',
    },
  ].filter(
    (nutrient): nutrient is typeof nutrient & { value: number } =>
      typeof nutrient.value === 'number' && Number.isFinite(nutrient.value),
  )

  if (nutrients.length === 0) return null

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: 1.5,
      }}
    >
      {nutrients.map(({ label, value, unit }) => (
        <Box key={label}>
          <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>
            {label}
          </Typography>
          <Typography sx={{ color: 'text.primary', fontWeight: 700 }}>
            {numberFormat.format(value)} {unit}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
