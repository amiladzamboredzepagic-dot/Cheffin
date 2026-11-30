import { Route } from 'react-router-dom'
import { RecipeDetailsPage } from './RecipeDetailsPage'

export const RECIPE_DETAILS_ROUTE = '/recipe/:recipeId'

export function getRecipeDetailsPath(recipeId: string): string {
  return `/recipe/${encodeURIComponent(recipeId)}`
}

export function getRecipeDetailsRouteElements() {
  return <Route path={RECIPE_DETAILS_ROUTE} element={<RecipeDetailsPage />} />
}
