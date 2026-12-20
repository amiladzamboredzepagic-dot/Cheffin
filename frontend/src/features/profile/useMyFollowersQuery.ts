import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { ProfileConnectionUser } from './profile.types'

const MY_FOLLOWERS = gql`
  query MyFollowers {
    myFollowers {
      id
      firstName
      lastName
      profileImage
    }
  }
` as TypedDocumentNode<
  { myFollowers: ProfileConnectionUser[] },
  Record<string, never>
>

export function useMyFollowersQuery() {
  return useQuery(MY_FOLLOWERS, {
    fetchPolicy: 'network-only',
  })
}
