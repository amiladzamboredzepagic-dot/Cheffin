import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../context/useAuth'
import {
  useMySavedRecipesSummaryQuery,
  type SavedRecipeSummary,
} from '../../recipes/hooks/useMySavedRecipesSummaryQuery'
import { useRemoveSavedRecipeMutation } from '../../recipes/hooks/useRemoveSavedRecipeMutation'
import { useSavePublicRecipeMutation } from '../../recipes/hooks/useSavePublicRecipeMutation'
import type { PublishedDiscoveryRecipe } from '../discovery.data'

interface DiscoveryRecipeSavingOptions {
  skipSavedRecipes?: boolean
  initialSavedRecipes?: SavedRecipeSummary[]
}

export function useDiscoveryRecipeSaving({
  skipSavedRecipes = false,
  initialSavedRecipes,
}: DiscoveryRecipeSavingOptions = {}) {
  const { t } = useTranslation()
  const { isAuthenticated, requireAuthentication } = useAuth()
  const { recipes: queriedSavedRecipes } = useMySavedRecipesSummaryQuery(
    skipSavedRecipes || !isAuthenticated || initialSavedRecipes !== undefined,
  )
  const { savePublicRecipe, loading: saving } = useSavePublicRecipeMutation()
  const { removeSavedRecipe, loading: removing } =
    useRemoveSavedRecipeMutation()

  const [saveErrorOpen, setSaveErrorOpen] = useState(false)
  const [saveDialogError, setSaveDialogError] = useState('')
  const [localSavedRecipes, setLocalSavedRecipes] = useState<
    SavedRecipeSummary[] | null
  >(initialSavedRecipes ?? null)
  const [recipeToSave, setRecipeToSave] =
    useState<PublishedDiscoveryRecipe | null>(null)
  const savedRecipes = localSavedRecipes ?? queriedSavedRecipes
  const savedRecipeIds = new Set(savedRecipes.map((recipe) => recipe.recipeId))
  const savedRecipeCollectionNames = new Map(
    savedRecipes.map((recipe) => [recipe.recipeId, recipe.collectionName]),
  )

  const updateSavedRecipe = (
    recipeId: string,
    savedRecipe: SavedRecipeSummary | null,
  ) => {
    if (initialSavedRecipes === undefined) return

    setLocalSavedRecipes((current) => {
      const currentRecipes = current ?? queriedSavedRecipes
      if (savedRecipe) {
        return [
          ...currentRecipes.filter((recipe) => recipe.recipeId !== recipeId),
          savedRecipe,
        ]
      }
      return currentRecipes.filter((recipe) => recipe.recipeId !== recipeId)
    })
  }

  const handleSaveChange = (recipe: PublishedDiscoveryRecipe) => {
    if (!isAuthenticated) {
      requireAuthentication()
      return
    }

    if (savedRecipeIds.has(recipe.id)) {
      setSaveErrorOpen(false)
      void removeSavedRecipe(recipe.id)
        .then(() => updateSavedRecipe(recipe.id, null))
        .catch((error: unknown) => {
          console.error('Failed to remove saved recipe:', error)
          setSaveErrorOpen(true)
        })
      return
    }

    setSaveDialogError('')
    setRecipeToSave(recipe)
  }

  const handleSaveRecipe = async (
    collectionId: string | null,
    collectionName: string | null,
  ) => {
    if (!recipeToSave) return

    setSaveDialogError('')
    try {
      await savePublicRecipe(recipeToSave.id, collectionId)
      updateSavedRecipe(recipeToSave.id, {
        recipeId: recipeToSave.id,
        collectionName,
      })
      setRecipeToSave(null)
    } catch (error) {
      console.error('Failed to save recipe:', error)
      setSaveDialogError(t('discovery.saveRecipeFailed'))
    }
  }

  return {
    savedRecipeIds,
    savedRecipeCollectionNames,
    saving,
    removing,
    saveErrorOpen,
    saveDialogError,
    recipeToSave,
    handleSaveChange,
    handleSaveRecipe,
    closeSaveDialog: () => setRecipeToSave(null),
    closeSaveError: () => setSaveErrorOpen(false),
  }
}
