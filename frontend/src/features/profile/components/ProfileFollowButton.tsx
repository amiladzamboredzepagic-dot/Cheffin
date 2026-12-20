import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { Loading } from '../../../components/ui/feedback/Loading'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'

const FOLLOW_USER = gql`
  mutation FollowUser($userId: String!) {
    followUser(userId: $userId)
  }
` as TypedDocumentNode<{ followUser: boolean }, { userId: string }>

const UNFOLLOW_USER = gql`
  mutation UnfollowUser($userId: String!) {
    unfollowUser(userId: $userId)
  }
` as TypedDocumentNode<{ unfollowUser: boolean }, { userId: string }>

export function ProfileFollowButton({
  userId,
  isFollowing,
  onFollowChange,
}: {
  userId: string
  isFollowing: boolean
  onFollowChange: (following: boolean) => void
}) {
  const { t } = useTranslation()
  const [followUser, { loading: followLoading }] = useMutation(FOLLOW_USER, {
    refetchQueries: ['UserProfile'],
  })
  const [unfollowUser, { loading: unfollowLoading }] = useMutation(
    UNFOLLOW_USER,
    {
      refetchQueries: ['UserProfile'],
    },
  )
  const [error, setError] = useState(false)
  const loading = followLoading || unfollowLoading

  const handleClick = async () => {
    setError(false)
    try {
      if (isFollowing) {
        await unfollowUser({ variables: { userId } })
      } else {
        await followUser({ variables: { userId } })
      }
      onFollowChange(!isFollowing)
    } catch (mutationError) {
      console.error('Failed to update user follow:', mutationError)
      setError(true)
    }
  }

  return (
    <>
      <ActionButton
        kind={isFollowing ? 'secondary' : 'primary'}
        aria-label={isFollowing ? t('profile.unfollow') : undefined}
        disabled={loading}
        onClick={handleClick}
        text={
          loading ? (
            <Loading inline size={18} label={t('common.loading')} />
          ) : (
            t(isFollowing ? 'profile.following' : 'profile.follow')
          )
        }
      />
      {error && (
        <StatusAlert severity="error">{t('profile.followError')}</StatusAlert>
      )}
    </>
  )
}
