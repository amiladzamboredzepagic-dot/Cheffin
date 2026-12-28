import { Box, Chip, Stack, Typography } from '@mui/material'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { RecipeNutrition } from '../../recipes.graphql'
import { RecipeNutrientHighlights } from './RecipeNutrientHighlights'
import { RecipeNutritionValues } from './RecipeNutritionValues'

interface RecipeNutritionFactsProps {
  nutrition: RecipeNutrition | null | undefined
}

export function RecipeNutritionFacts({ nutrition }: RecipeNutritionFactsProps) {
  const { t, i18n } = useTranslation()
  const titleId = useId()

  if (!nutrition) return null

  const hasNutritionValues = Object.values(nutrition).some(
    (value) => typeof value === 'number' && Number.isFinite(value),
  )
  if (!hasNutritionValues) return null

  const numberFormat = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumFractionDigits: 1,
  })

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
        {nutrition.source === 'usda_food_data_central' && (
          <Chip
            component="a"
            href="https://fdc.nal.usda.gov/"
            target="_blank"
            rel="noreferrer"
            label={t('recipeDetails.nutritionSource')}
            size="small"
            color="success"
            variant="filled"
            sx={{ alignSelf: 'flex-start' }}
          />
        )}
        <RecipeNutrientHighlights nutrition={nutrition} />
        <RecipeNutritionValues
          nutrition={nutrition}
          numberFormat={numberFormat}
        />
        <Typography sx={{ color: 'text.secondary', fontSize: 11 }}>
          {t(
            nutrition.source === 'usda_food_data_central'
              ? 'recipeDetails.nutritionApiNote'
              : 'recipeDetails.nutritionNote',
          )}
        </Typography>
      </Stack>
    </Box>
  )
}
