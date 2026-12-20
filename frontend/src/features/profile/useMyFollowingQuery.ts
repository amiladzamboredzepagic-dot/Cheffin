import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'

export interface FollowedUser {
  id: string
  firstName: string | null
  lastName: string | null
  profileImage: string | null
}

const MY_FOLLOWING = gql`
  query MyFollowing {
    myFollowing {
      id
      firstName
      lastName
      profileImage
    }
  }
` as TypedDocumentNode<{ myFollowing: FollowedUser[] }, Record<string, never>>

export function useMyFollowingQuery() {
  return useQuery(MY_FOLLOWING, {
    fetchPolicy: 'network-only',
  })
}
