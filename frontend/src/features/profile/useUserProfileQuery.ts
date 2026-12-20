import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { ProfileRecipe } from './components/ProfileRecipesPanel'
import type { ProfileConnectionUser } from './profile.types'

interface UserProfile {
  id: string
  firstName: string | null
  lastName: string | null
  profileImage: string | null
  isFollowing: boolean
  followersCount: number
  following: ProfileConnectionUser[]
  followers: ProfileConnectionUser[]
  recipes: ProfileRecipe[]
}

const USER_PROFILE = gql`
  query UserProfile($userId: String!) {
    userProfile(userId: $userId) {
      id
      firstName
      lastName
      profileImage
      isFollowing
      followersCount
      following {
        id
        firstName
        lastName
        profileImage
      }
      followers {
        id
        firstName
        lastName
        profileImage
      }
      recipes {
        id
        title
        description
        prepTimeMinutes
        servings
        dietaryPreferences
        cuisine
        difficulty
        imageUrl
        photoContentType
        photoBase64
      }
    }
  }
` as TypedDocumentNode<{ userProfile: UserProfile | null }, { userId: string }>

export function useUserProfileQuery(userId: string) {
  return useQuery(USER_PROFILE, {
    variables: { userId },
    fetchPolicy: 'network-only',
  })
}
