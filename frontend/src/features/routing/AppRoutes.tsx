import { Navigate, Routes, Route } from 'react-router-dom'
import { LandingPage } from '../landing/LandingPage'
import { LibraryPage } from '../library/LibraryPage'
import { getLibraryRouteElements } from '../library/LibraryRoutes'
import { getRecipeCreateRouteElements } from '../recipes/create/RecipeCreateRoutes'
import { getRecipeEditRouteElements } from '../recipes/edit/RecipeEditRoutes'
import { getRecipeDetailsRouteElements } from '../recipes/detail/RecipeDetailsRoutes'
import { ProtectedRoute } from './ProtectedRoute'
import { DiscoveryPage } from '../discovery/DiscoveryPage'
import { getProfileRouteElements } from '../profile/ProfileRoutes'
import { AdminPage } from '../admin/AdminPage'
import { AdminRoute } from './AdminRoute'
import { MealPlannerPage } from '../meal-planner/MealPlannerPage'
import { EmailVerificationPage } from '../login/EmailVerificationPage'

export function AppRoutes() {
  const libraryPage = (
    <ProtectedRoute>
      <LibraryPage />
    </ProtectedRoute>
  )

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/verify-email" element={<EmailVerificationPage />} />
      <Route path="/explore" element={<DiscoveryPage />} />
      <Route
        path="/meal-planner"
        element={
          <ProtectedRoute>
            <MealPlannerPage />
          </ProtectedRoute>
        }
      />
      {getProfileRouteElements()}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          </ProtectedRoute>
        }
      />
      {getLibraryRouteElements(libraryPage)}
      {getRecipeCreateRouteElements()}
      {getRecipeDetailsRouteElements()}
      {getRecipeEditRouteElements()}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
