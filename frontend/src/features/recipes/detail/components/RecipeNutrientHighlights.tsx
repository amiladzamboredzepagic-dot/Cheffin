import { Box, Link, Typography, useTheme } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Chip } from '../../../../components/ui/chips/Chip'
import { Flex } from '../../../../components/ui/layout/Flex'
import type { RecipeNutrition } from '../../recipes.graphql'
import { getRecipeNutrientHighlights } from '../nutrientHighlights'

interface RecipeNutrientHighlightsProps {
  nutrition: RecipeNutrition
}

const NUTRITION_CLAIMS_REGULATION_URL =
  'https://eur-lex.europa.eu/eli/reg/2006/1924'

const highlightTranslationKeys = {
  protein: {
    label: 'recipeDetails.nutrientBadgeProtein',
    criteria: 'recipeDetails.nutrientBadgeProteinCriteria',
  },
  fiber: {
    label: 'recipeDetails.nutrientBadgeFiber',
    criteria: 'recipeDetails.nutrientBadgeFiberCriteria',
  },
  fiberSource: {
    label: 'recipeDetails.nutrientBadgeFiberSource',
    criteria: 'recipeDetails.nutrientBadgeFiberSourceCriteria',
  },
}

export function RecipeNutrientHighlights({
  nutrition,
}: RecipeNutrientHighlightsProps) {
  const { t } = useTranslation()
  const theme = useTheme()
  const highlights = getRecipeNutrientHighlights(nutrition)

  if (highlights.length === 0) return null

  return (
    <Box role="group" aria-label={t('recipeDetails.nutrientHighlightsTitle')}>
      <Typography sx={{ color: 'text.secondary', fontSize: 13, mb: 1 }}>
        {t('recipeDetails.nutrientHighlightsTitle')}
      </Typography>
      <Flex wrap="wrap" gap={1}>
        {highlights.map(({ nutrient }) => {
          const translationKeys = highlightTranslationKeys[nutrient]
          const label = t(translationKeys.label)
          const criteria = t(translationKeys.criteria)

          return (
            <Chip
              key={nutrient}
              label={label}
              size="small"
              title={criteria}
              ariaLabel={`${label}: ${criteria}`}
              tabIndex={0}
              backgroundColor={theme.palette.background.recipeAccent}
              textColor={theme.palette.success.main}
              borderColor={theme.palette.background.recipeAccent}
            />
          )
        })}
      </Flex>
      <Typography sx={{ color: 'text.secondary', fontSize: 11, mt: 1 }}>
        {t(
          nutrition.source === 'usda_food_data_central'
            ? 'recipeDetails.nutrientHighlightsApiNote'
            : 'recipeDetails.nutrientHighlightsNote',
        )}{' '}
        <Link
          href={NUTRITION_CLAIMS_REGULATION_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('recipeDetails.nutrientHighlightsSource')}
        </Link>
      </Typography>
    </Box>
  )
}
