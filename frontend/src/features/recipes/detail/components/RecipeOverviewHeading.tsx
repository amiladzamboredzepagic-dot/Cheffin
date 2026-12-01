import { Box, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { alpha } from '@mui/material/styles'
import { Link } from 'react-router-dom'
import { UserAvatar } from '../../../../components/ui/UserAvatar'
import { profileTabPath } from '../../../profile/profilePaths'
import { RECIPE_DETAILS_SOURCE } from '../recipeDetails.constants'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeOverviewHeading({
  recipe,
}: {
  recipe: RecipeDetailsData
}) {
  const { t } = useTranslation()
  return (
    <>
      <Stack
        direction="row"
        sx={{ mb: 1.5, flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
      >
        {[
          ...recipe.tags.slice(0, 3),
          ...(recipe.source === RECIPE_DETAILS_SOURCE.MINE
            ? [t(recipe.isDraft ? 'library.draft' : 'library.published')]
            : []),
        ].map((tag, index) => (
          <Typography
            key={`${tag}-${index}`}
            component="span"
            sx={(theme) => ({
              px: 1.5,
              py: 0.5,
              borderRadius: 4,
              bgcolor: alpha(theme.palette.common.white, 0.2),
              fontSize: 'caption.fontSize',
            })}
          >
            {tag}
          </Typography>
        ))}
      </Stack>
      <Typography
        component="h1"
        sx={{
          fontFamily: (theme) => theme.typography.fontFamilySerif,
          fontSize: { xs: 36, md: 44, xl: 48 },
          fontWeight: 'fontWeightMedium',
          lineHeight: 1.12,
          color: 'common.white',
        }}
      >
        {recipe.title}
      </Typography>
      {recipe.description && (
        <Typography sx={{ mt: 1.5, color: 'common.white', lineHeight: 1.65 }}>
          {recipe.description}
        </Typography>
      )}

      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          mt: 2.5,
        }}
      >
        <Stack
          direction="row"
          spacing={1.25}
          component={recipe.creator?.id ? Link : 'div'}
          to={
            recipe.creator?.id
              ? profileTabPath(recipe.creator.id, 'recipes')
              : undefined
          }
          aria-label={
            recipe.creator?.id
              ? t('recipeDetails.viewCreatorProfile', {
                  name: recipe.creatorLabel,
                })
              : undefined
          }
          sx={{
            alignItems: 'center',
            color: 'inherit',
            textDecoration: 'none',
          }}
        >
          <UserAvatar
            firstName={
              recipe.creator ? recipe.creator.firstName : recipe.creatorLabel
            }
            lastName={recipe.creator?.lastName}
            imageUrl={recipe.creator?.image}
            size={42}
          />
          <Box>
            <Typography
              sx={{ fontSize: 'body1.fontSize', fontWeight: 'fontWeightBold' }}
            >
              {recipe.creatorLabel}
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </>
  )
}
