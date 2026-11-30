import { matchPath } from 'react-router-dom'
import { isLibraryTabPath, LIBRARY_ROUTES } from '../../library/LibraryRoutes'
import { RECIPE_DETAILS_SOURCE } from './recipeDetails.constants'
import type { RecipeDetailsData } from './recipeDetails.types'

export function getRecipeBreadcrumbParent(
  state: unknown,
  source: RecipeDetailsData['source'],
) {
  const returnTo =
    typeof state === 'object' &&
    state !== null &&
    'returnTo' in state &&
    typeof state.returnTo === 'string'
      ? state.returnTo
      : undefined

  const isLibraryOrigin =
    returnTo !== undefined &&
    (isLibraryTabPath(returnTo) ||
      Boolean(matchPath(LIBRARY_ROUTES.COLLECTION, returnTo)) ||
      Boolean(matchPath(LIBRARY_ROUTES.COLLECTION_DRAFTS, returnTo)) ||
      Boolean(matchPath(LIBRARY_ROUTES.COLLECTION_PUBLISHED, returnTo)))
  const isDiscoveryOrigin = returnTo === '/explore'
  const libraryParent =
    isLibraryOrigin ||
    (!isDiscoveryOrigin && source === RECIPE_DETAILS_SOURCE.MINE)
  const parentPath = isLibraryOrigin
    ? returnTo
    : libraryParent
      ? LIBRARY_ROUTES.MY_RECIPES
      : '/explore'

  return { libraryParent, parentPath }
}
