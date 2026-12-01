import type { ReactNode } from 'react'
import { alpha, Box } from '@mui/material'
import { ImageOff } from 'lucide-react'
import { Flex } from '../../../../components/ui/layout/Flex'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeOverviewImage({
  recipe,
  children,
}: {
  recipe: RecipeDetailsData
  children: ReactNode
}) {
  return (
    <Flex
      align="flex-end"
      gap={0}
      sx={{
        minHeight: { xs: 400, md: 480 },
        position: 'relative',
        overflow: 'hidden',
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
            position: 'absolute',
            inset: 0,
            objectFit: 'cover',
          }}
        />
      ) : (
        <Box
          component={ImageOff}
          size={48}
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: '25%',
            left: '50%',
            transform: 'translateX(-50%)',
            color: 'text.secondary',
          }}
        />
      )}
      <Box
        aria-hidden="true"
        sx={(theme) => ({
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(to top, ${alpha(theme.palette.common.black, 0.88)}, ${alpha(theme.palette.common.black, 0.25)})`,
        })}
      />
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          maxWidth: 1120,
          mx: 'auto',
          px: { xs: 2, sm: 3, md: 4 },
          pt: 5,
          pb: 7,
          color: 'common.white',
        }}
      >
        {children}
      </Box>
    </Flex>
  )
}
