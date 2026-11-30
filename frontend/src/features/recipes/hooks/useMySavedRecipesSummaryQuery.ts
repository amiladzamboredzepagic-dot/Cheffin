import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'

export interface SavedRecipeSummary {
  recipeId: string
  collectionName: string | null
}

interface MySavedRecipesSummaryQueryData {
  mySavedRecipesSummary: SavedRecipeSummary[]
}

const MY_SAVED_RECIPES_SUMMARY = gql`
  query MySavedRecipesSummary {
    mySavedRecipesSummary {
      recipeId
      collectionName
    }
  }
` as TypedDocumentNode<MySavedRecipesSummaryQueryData>

export function useMySavedRecipesSummaryQuery(skip = false) {
  const { data, error } = useQuery(MY_SAVED_RECIPES_SUMMARY, {
    fetchPolicy: 'network-only',
    skip,
  })

  return {
    recipes: data?.mySavedRecipesSummary ?? [],
    error,
  }
}
