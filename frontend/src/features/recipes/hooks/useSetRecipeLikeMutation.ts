import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'

interface SetRecipeLikeVariables {
  recipeId: string
  liked: boolean
}

const SET_RECIPE_LIKE = gql`
  mutation SetRecipeLike($recipeId: String!, $liked: Boolean!) {
    setRecipeLike(recipeId: $recipeId, liked: $liked)
  }
` as TypedDocumentNode<{ setRecipeLike: boolean }, SetRecipeLikeVariables>

export function useSetRecipeLikeMutation() {
  const [mutate, { loading }] = useMutation(SET_RECIPE_LIKE)

  const setRecipeLike = async (recipeId: string, liked: boolean) => {
    const result = await mutate({ variables: { recipeId, liked } })
    if (result.data?.setRecipeLike === undefined) {
      throw new Error('Recipe like returned no result')
    }
    return result.data.setRecipeLike
  }

  return { setRecipeLike, loading }
}
