import { Button, Stack } from '@mui/material'
import { Printer, Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { PageBreadcrumbs } from '../../../../components/ui/navigation/PageBreadcrumbs'
import { getRecipeBreadcrumbParent } from '../recipeDetailsBreadcrumbs.utils'
import type { RecipeDetailsData } from '../recipeDetails.types'

export function RecipeDetailsHeader({
  recipe,
  onShare,
}: {
  recipe: RecipeDetailsData
  onShare: () => void
}) {
  const { t } = useTranslation()
  const { state } = useLocation()
  const { libraryParent, parentPath } = getRecipeBreadcrumbParent(
    state,
    recipe.source,
  )

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      sx={{
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 1.5,
        mb: 2,
      }}
    >
      <PageBreadcrumbs
        ariaLabel={t('recipeDetails.breadcrumbs')}
        sx={{
          color: 'common.white',
          '& .MuiTypography-root': { color: 'common.white' },
        }}
        items={[
          {
            label: t(
              libraryParent ? 'navigation.myLibrary' : 'navigation.discover',
            ),
            to: parentPath,
          },
          { label: recipe.title },
        ]}
      />
      <Stack direction="row" spacing={2}>
        <Button
          startIcon={<Printer size={16} />}
          onClick={() => window.print()}
          sx={{ color: 'common.white', fontSize: 'caption.fontSize' }}
        >
          {t('recipeDetails.print')}
        </Button>
        <Button
          startIcon={<Share2 size={16} />}
          onClick={() => void onShare()}
          sx={{ color: 'common.white', fontSize: 'caption.fontSize' }}
        >
          {t('recipeDetails.share')}
        </Button>
      </Stack>
    </Stack>
  )
}
