import { Alert, Box, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'
import { RecipeSourceLink } from './RecipeSourceLink'

export function RecipeInstructions({ recipe }: { recipe: RecipeDetailsData }) {
  const { t } = useTranslation()
  return (
    <Box>
      <Typography
        component="h2"
        sx={{
          mb: 2.5,
          fontFamily: (theme) => theme.typography.fontFamilySerif,
          fontSize: 28,
          color: 'text.label',
        }}
      >
        {t('recipeDetails.methodTitle')}
      </Typography>
      {recipe.steps.length > 0 ? (
        <Stack spacing={2.25}>
          {recipe.steps.map((step, index) => (
            <Stack
              key={`${recipe.id}-step-${index}`}
              direction="row"
              spacing={2}
              sx={{
                alignItems: 'flex-start',
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: 34,
                  height: 34,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  bgcolor: 'background.recipeAccent',
                  color: 'success.main',
                  fontFamily: (theme) => theme.typography.fontFamilySerif,
                  fontSize: 'subtitle1.fontSize',
                }}
              >
                {index + 1}
              </Box>
              <Box>
                <Typography
                  sx={{
                    mb: 0.75,
                    color: 'text.recipePrimary',
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                >
                  {step.title ||
                    t('recipeDetails.stepLabel', { count: index + 1 })}
                </Typography>
                <Typography
                  sx={{
                    color: 'text.recipeSecondary',
                    fontSize: 16,
                    lineHeight: 1.7,
                  }}
                >
                  {step.description}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Stack>
      ) : (
        <Alert severity="info">
          {t('recipeDetails.instructionsUnavailable')}
        </Alert>
      )}
      {recipe.nutrition && (
        <Typography sx={{ mt: 2.5, color: 'text.secondary', fontSize: 10 }}>
          {t('recipeDetails.nutritionNote')}
        </Typography>
      )}
      {recipe.sourceUrl && <RecipeSourceLink sourceUrl={recipe.sourceUrl} />}
    </Box>
  )
}
