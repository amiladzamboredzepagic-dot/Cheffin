import { Box, Divider, Stack, Typography } from '@mui/material'
import { ChefHat, Clock3, UsersRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeOverviewStats({
  recipe,
  servings,
}: {
  recipe: RecipeDetailsData
  servings: number
}) {
  const { t } = useTranslation()
  const stats = [
    recipe.minutes !== null
      ? {
          icon: <Clock3 size={20} />,
          value: t('recipeDetails.minutes', { count: recipe.minutes }),
          label: t('recipeDetails.totalTime'),
        }
      : null,
    recipe.difficulty
      ? {
          icon: <ChefHat size={20} />,
          value: t(`discovery.difficulties.${recipe.difficulty}`, {
            defaultValue: recipe.difficulty,
          }),
          label: t('recipeDetails.difficulty'),
        }
      : null,
    recipe.servings !== null
      ? {
          icon: <UsersRound size={20} />,
          value:
            servings === 1
              ? t('recipeDetails.servingOne')
              : t('recipeDetails.servingCount', { count: servings }),
          label: t('recipeDetails.makes'),
        }
      : null,
  ].filter((stat): stat is NonNullable<typeof stat> => stat !== null)

  if (stats.length === 0) return null

  return (
    <>
      <Divider />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`,
          gap: 1,
          py: 2,
        }}
      >
        {stats.map((item) => (
          <Stack
            key={item.label}
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              minWidth: 0,
              color: 'success.main',
            }}
          >
            {item.icon}
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  color: 'text.primary',
                  fontSize: 'body2.fontSize',
                  fontWeight: 'fontWeightBold',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.value}
              </Typography>
              <Typography
                sx={{ color: 'text.secondary', fontSize: 'caption.fontSize' }}
              >
                {item.label}
              </Typography>
            </Box>
          </Stack>
        ))}
      </Box>
      <Divider />
    </>
  )
}
