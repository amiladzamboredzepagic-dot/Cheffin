import { useState } from 'react'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeInstructions({ recipe }: { recipe: RecipeDetailsData }) {
  const { t } = useTranslation()
  const [cookingMode, setCookingMode] = useState(false)
  return (
    <Box>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 2.5,
        }}
      >
        <Typography
          component="h2"
          sx={{
            fontFamily: (theme) => theme.typography.fontFamilySerif,
            fontSize: 28,
            color: 'text.label',
          }}
        >
          {t('recipeDetails.methodTitle')}
        </Typography>
        {recipe.steps.length > 0 && (
          <Button
            onClick={() => setCookingMode((current) => !current)}
            sx={{
              color: 'primary.light',
              fontSize: 12,
              whiteSpace: 'nowrap',
            }}
          >
            {cookingMode
              ? t('recipeDetails.exitCookingMode')
              : t('recipeDetails.startCookingMode')}
          </Button>
        )}
      </Stack>
      {recipe.steps.length > 0 ? (
        <Stack spacing={2.25}>
          {recipe.steps.map((step, index) => (
            <Stack
              key={`${recipe.id}-step-${index}`}
              direction="row"
              spacing={2}
              sx={{
                alignItems: 'flex-start',
                p: cookingMode ? 1.5 : 0,
                borderRadius: 2,
                bgcolor: cookingMode ? 'background.paper' : 'transparent',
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
                  bgcolor: 'background.accent',
                  color: 'primary.light',
                  fontSize: 13,
                }}
              >
                {index + 1}
              </Box>
              <Box>
                <Typography sx={{ mb: 0.75, fontSize: 14, fontWeight: 700 }}>
                  {step.title ||
                    t('recipeDetails.stepLabel', { count: index + 1 })}
                </Typography>
                <Typography
                  sx={{
                    color: 'text.secondary',
                    fontSize: cookingMode ? 16 : 13,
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
    </Box>
  )
}
