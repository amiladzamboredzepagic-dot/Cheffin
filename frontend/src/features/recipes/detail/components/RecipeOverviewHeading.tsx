import { Box, Button, Stack, Typography } from '@mui/material'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { Chip } from '../../../../components/ui/chips/Chip'
import { UserAvatar } from '../../../../components/ui/UserAvatar'
import { getRecipeEditPath } from '../../edit/RecipeEditRoutes'
import { RECIPE_DETAILS_SOURCE } from '../recipeDetails.constants'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeOverviewHeading({
  recipe,
}: {
  recipe: RecipeDetailsData
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation()

  return (
    <>
      <Stack
        direction="row"
        sx={{ mb: 1.5, flexWrap: 'wrap', alignItems: 'center', gap: '7px' }}
      >
        {recipe.tags.slice(0, 3).map((tag, index) => (
          <Chip key={`${tag}-${index}`} label={tag} />
        ))}
      </Stack>
      <Typography
        component="h1"
        sx={{
          fontFamily: (theme) => theme.typography.fontFamilySerif,
          fontSize: { xs: 36, md: 44, xl: 48 },
          fontWeight: 600,
          lineHeight: 1.12,
          color: 'text.label',
        }}
      >
        {recipe.title}
      </Typography>
      {recipe.description && (
        <Typography sx={{ mt: 1.5, color: 'text.secondary', lineHeight: 1.65 }}>
          {recipe.description}
        </Typography>
      )}

      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          mt: 2.5,
          mb: 2.5,
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <UserAvatar
            firstName={
              recipe.creator ? recipe.creator.firstName : recipe.creatorLabel
            }
            lastName={recipe.creator?.lastName}
            imageUrl={recipe.creator?.image}
            size={42}
          />
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
              {recipe.creatorLabel}
            </Typography>
          </Box>
        </Stack>
        {recipe.source === RECIPE_DETAILS_SOURCE.MINE && (
          <Button
            endIcon={<ArrowRight size={15} />}
            onClick={() =>
              navigate(getRecipeEditPath(recipe.id), {
                state: { fromRecipeDetails: true, recipeDetailsState: state },
              })
            }
            sx={{ color: 'primary.light', fontSize: 12 }}
          >
            {t('recipeDetails.editRecipe')}
          </Button>
        )}
      </Stack>
    </>
  )
}
