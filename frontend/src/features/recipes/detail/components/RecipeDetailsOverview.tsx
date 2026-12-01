import { Box, Stack } from '@mui/material'
import type { RecipeDetailsData } from '../recipeDetails.types'
import { RecipeDetailsHeader } from './RecipeDetailsHeader'
import { RecipeOverviewActions } from './RecipeOverviewActions'
import { RecipeOverviewHeading } from './RecipeOverviewHeading'
import { RecipeOverviewImage } from './RecipeOverviewImage'
import { RecipeOverviewStats } from './RecipeOverviewStats'

interface RecipeDetailsOverviewProps {
  recipe: RecipeDetailsData
  servings: number
  isSaved: boolean
  savedCollectionName: string | null | undefined
  saving: boolean
  removing: boolean
  onShare: () => void
  onSave: () => void
}

export function RecipeDetailsOverview({
  recipe,
  servings,
  isSaved,
  savedCollectionName,
  saving,
  removing,
  onShare,
  onSave,
}: RecipeDetailsOverviewProps) {
  return (
    <Box>
      <RecipeOverviewImage recipe={recipe}>
        <RecipeDetailsHeader recipe={recipe} onShare={onShare} />
        <RecipeOverviewHeading recipe={recipe} />
      </RecipeOverviewImage>
      <Box sx={{ maxWidth: 1120, mx: 'auto', px: { xs: 2, sm: 3, md: 4 } }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          sx={{
            position: 'relative',
            mt: -4,
            p: { xs: 2, sm: 2.5 },
            gap: 2,
            alignItems: { xs: 'stretch', md: 'center' },
            justifyContent: 'space-between',
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            boxShadow: 3,
          }}
        >
          <RecipeOverviewStats recipe={recipe} servings={servings} />
          <RecipeOverviewActions
            recipe={recipe}
            isSaved={isSaved}
            savedCollectionName={savedCollectionName}
            saving={saving}
            removing={removing}
            onSave={onSave}
          />
        </Stack>
      </Box>
    </Box>
  )
}
