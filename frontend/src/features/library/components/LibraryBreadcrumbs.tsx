import { useTranslation } from 'react-i18next'
import {
  PageBreadcrumbs,
  type BreadcrumbItem,
} from '../../../components/ui/navigation/PageBreadcrumbs'
import {
  getLibraryRecipeStatusFromPath,
  LIBRARY_ROUTES,
  libraryCollectionPath,
} from '../LibraryRoutes'
import { RECIPE_STATUS_FILTER } from './recipeStatusFilter'

interface LibraryBreadcrumbsProps {
  pathname: string
  collectionId?: string
  collectionName?: string
  loading: boolean
}

export function LibraryBreadcrumbs({
  pathname,
  collectionId,
  collectionName,
  loading,
}: LibraryBreadcrumbsProps) {
  const { t } = useTranslation()
  const status = getLibraryRecipeStatusFromPath(pathname)

  if (!collectionId && status === RECIPE_STATUS_FILTER.ALL) return null

  const breadcrumbs: BreadcrumbItem[] = [
    { label: t('navigation.home'), to: '/' },
    { label: t('navigation.myLibrary'), to: LIBRARY_ROUTES.SAVED },
    collectionId
      ? { label: t('library.collections'), to: LIBRARY_ROUTES.COLLECTIONS }
      : { label: t('library.myRecipes'), to: LIBRARY_ROUTES.MY_RECIPES },
  ]

  if (collectionId) {
    breadcrumbs.push({
      label:
        collectionName ??
        t(loading ? 'common.loading' : 'library.openCollection'),
      to: libraryCollectionPath(collectionId),
    })
  }
  if (status !== RECIPE_STATUS_FILTER.ALL) {
    breadcrumbs.push({
      label: t(
        status === RECIPE_STATUS_FILTER.DRAFTS
          ? 'library.drafts'
          : 'library.published',
      ),
    })
  }

  return <PageBreadcrumbs items={breadcrumbs} sx={{ mb: 3 }} />
}
