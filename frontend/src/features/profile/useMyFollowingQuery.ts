import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { ProfileConnectionUser } from './profile.types'

const MY_FOLLOWING = gql`
  query MyFollowing {
    myFollowing {
      id
      firstName
      lastName
      profileImage
    }
  }
` as TypedDocumentNode<
  { myFollowing: ProfileConnectionUser[] },
  Record<string, never>
>

export function useMyFollowingQuery() {
  return useQuery(MY_FOLLOWING, {
    fetchPolicy: 'network-only',
  })
}
