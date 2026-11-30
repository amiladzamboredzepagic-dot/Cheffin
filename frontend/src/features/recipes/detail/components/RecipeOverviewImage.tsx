import { Box, Chip } from '@mui/material'
import { ImageOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { RECIPE_DETAILS_SOURCE } from '../recipeDetails.constants'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeOverviewImage({ recipe }: { recipe: RecipeDetailsData }) {
  const { t } = useTranslation()

  return (
    <Box
      sx={{
        minHeight: { xs: 300, sm: 420, lg: 504 },
        height: { lg: 504 },
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 3,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'background.secondary',
      }}
    >
      {recipe.imageUrl ? (
        <Box
          component="img"
          src={recipe.imageUrl}
          alt={recipe.title}
          sx={{
            width: '100%',
            height: '100%',
            minHeight: 'inherit',
            objectFit: 'cover',
          }}
        />
      ) : (
        <Box
          component={ImageOff}
          size={48}
          aria-hidden="true"
          sx={{ color: 'text.secondary' }}
        />
      )}
      {recipe.source === RECIPE_DETAILS_SOURCE.MINE && (
        <Chip
          label={t(recipe.isDraft ? 'library.draft' : 'library.published')}
          sx={{
            position: 'absolute',
            left: 18,
            bottom: 18,
            bgcolor: 'background.paper',
            color: 'text.label',
            fontWeight: 600,
          }}
        />
      )}
    </Box>
  )
}
