import { Box, Stack, Typography } from '@mui/material'
import { ChefHat, Clock3, UsersRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Flex } from '../../../../components/ui/layout/Flex'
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
    <Flex align="stretch" wrap="wrap" gap={{ xs: 2, sm: 3, lg: 5 }}>
      {stats.map((item) => (
        <Stack
          key={item.label}
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: 'background.recipeAccent',
              color: 'success.main',
            }}
          >
            {item.icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                color: 'text.secondary',
                fontSize: 'caption.fontSize',
              }}
            >
              {item.label}
            </Typography>
            <Typography
              sx={{
                color: 'text.primary',
                fontSize: 'body2.fontSize',
                fontWeight: 'fontWeightBold',
              }}
            >
              {item.value}
            </Typography>
          </Box>
        </Stack>
      ))}
    </Flex>
  )
}
