import { Box, Stack } from '@mui/material'
import type { RecipeDetailsData } from '../recipeDetails.types'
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
  onSave: () => void
}

export function RecipeDetailsOverview({
  recipe,
  servings,
  isSaved,
  savedCollectionName,
  saving,
  removing,
  onSave,
}: RecipeDetailsOverviewProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          lg: 'minmax(0, 620px) minmax(0, 1fr)',
        },
        gap: { xs: 4, lg: 5.5 },
        alignItems: 'stretch',
      }}
    >
      <RecipeOverviewImage recipe={recipe} />

      <Stack sx={{ minWidth: 0 }}>
        <RecipeOverviewHeading recipe={recipe} />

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
  )
}
