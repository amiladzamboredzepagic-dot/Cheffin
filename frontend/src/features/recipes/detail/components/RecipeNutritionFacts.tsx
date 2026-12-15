import { Box, Stack, Typography } from '@mui/material'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { RecipeNutrition } from '../../recipes.graphql'

interface RecipeNutritionFactsProps {
  nutrition: RecipeNutrition | null | undefined
}

export function RecipeNutritionFacts({ nutrition }: RecipeNutritionFactsProps) {
  const { t, i18n } = useTranslation()
  const titleId = useId()

  if (!nutrition) return null

  const numberFormat = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumFractionDigits: 1,
  })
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
      nutrient.value !== null,
  )

  if (nutrients.length === 0) return null

  return (
    <Box
      component="section"
      aria-labelledby={titleId}
      sx={{
        maxWidth: 1120,
        mx: 'auto',
        px: { xs: 2, sm: 3, md: 4 },
        pt: { xs: 4, md: 5 },
      }}
    >
      <Stack
        spacing={2}
        sx={{
          p: { xs: 2, sm: 2.5 },
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Typography
          component="h2"
          id={titleId}
          sx={{
            color: 'text.label',
            fontFamily: (theme) => theme.typography.fontFamilySerif,
            fontSize: 24,
          }}
        >
          {t('recipeDetails.nutritionPerServing')}
        </Typography>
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
        <Typography sx={{ color: 'text.secondary', fontSize: 11 }}>
          {t('recipeDetails.nutritionNote')}
        </Typography>
      </Stack>
    </Box>
  )
}
