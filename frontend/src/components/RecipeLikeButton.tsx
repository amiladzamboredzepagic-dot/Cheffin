import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FeedbackSnackbar } from './ui/feedback/FeedbackSnackbar'
import { useAuth } from '../context/useAuth'
import { useSetRecipeLikeMutation } from '../features/recipes/hooks/useSetRecipeLikeMutation'
import { RecipeLikeControl } from './RecipeLikeControl'

interface RecipeLikeButtonProps {
  recipeId: string
  title: string
  liked?: boolean
  display?: 'inline' | 'action'
}

export function RecipeLikeButton({
  recipeId,
  title,
  liked = false,
  display = 'inline',
}: RecipeLikeButtonProps) {
  const { t } = useTranslation()
  const [localLiked, setLocalLiked] = useState(liked)
  const [errorOpen, setErrorOpen] = useState(false)
  const { isAuthenticated, requireAuthentication } = useAuth()
  const { setRecipeLike, loading } = useSetRecipeLikeMutation()
  const isLiked = localLiked
  const label = t(isLiked ? 'recipeCard.unlike' : 'recipeCard.like', { title })

  const handleClick = async () => {
    if (loading) return
    if (!isAuthenticated) {
      requireAuthentication()
      return
    }

    setErrorOpen(false)
    try {
      setLocalLiked(await setRecipeLike(recipeId, !isLiked))
    } catch (error) {
      console.error('Failed to update recipe like:', error)
      setErrorOpen(true)
    }
  }

  return (
    <>
      <RecipeLikeControl
        display={display}
        isLiked={isLiked}
        label={label}
        actionText={t(
          isLiked ? 'recipeCard.likedAction' : 'recipeCard.likeAction',
        )}
        loading={loading}
        onClick={() => void handleClick()}
      />
      <FeedbackSnackbar
        open={errorOpen}
        severity="error"
        message={t('recipeCard.likeFailed')}
        onClose={() => setErrorOpen(false)}
      />
    </>
  )
}
