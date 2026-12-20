import { Route } from 'react-router-dom'
import { ProtectedRoute } from '../routing/ProtectedRoute'
import {
  OwnProfileRedirect,
  ProfileBaseRedirect,
  ProfileRoutePage,
} from './ProfileRoutePage'
import { PROFILE_TAB_VALUES } from './profileTabs'

export function getProfileRouteElements() {
  return (
    <>
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <OwnProfileRedirect />
          </ProtectedRoute>
        }
      />
      {PROFILE_TAB_VALUES.map((tab) => (
        <Route
          key={tab}
          path={`/profile/${tab}`}
          element={
            <ProtectedRoute>
              <OwnProfileRedirect tab={tab} />
            </ProtectedRoute>
          }
        />
      ))}
      <Route
        path="/profile/:userId"
        element={
          <ProtectedRoute>
            <ProfileBaseRedirect />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile/:userId/:tab"
        element={
          <ProtectedRoute>
            <ProfileRoutePage />
          </ProtectedRoute>
        }
      />
    </>
  )
}
