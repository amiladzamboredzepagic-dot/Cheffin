import { useLazyQuery } from '@apollo/client/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  EMPTY_RECIPE_NUTRITION,
  ESTIMATE_RECIPE_NUTRITION,
  type EstimateRecipeNutritionData,
  type EstimateRecipeNutritionVariables,
  type RecipeNutritionInput,
} from '../../recipes.graphql'
import type { RecipeIngredient } from '../../recipeIngredients'

export type RecipeNutritionLookupStatus =
  'incomplete' | 'loading' | 'ready' | 'error'

interface LookupState {
  key: string
  status: Exclude<RecipeNutritionLookupStatus, 'incomplete'>
  errorMessage?: string
}

export function useRecipeNutritionEstimate(
  ingredients: RecipeIngredient[],
  servings: number | null,
  onChange: (values: RecipeNutritionInput) => void,
  enabled = true,
) {
  const { t } = useTranslation()
  const [lookupState, setLookupState] = useState<LookupState | null>(null)
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])
  const [estimateNutrition] = useLazyQuery<
    EstimateRecipeNutritionData,
    EstimateRecipeNutritionVariables
  >(ESTIMATE_RECIPE_NUTRITION, { fetchPolicy: 'no-cache' })
  const missingAmountIngredients = ingredients
    .map((ingredient, index) => ({
      ingredient,
      index,
    }))
    .filter(
      ({ ingredient }) =>
        ingredient.amount === null ||
        !Number.isFinite(ingredient.amount) ||
        ingredient.amount <= 0,
    )
    .map(
      ({ ingredient, index }) =>
        ingredient.name.trim() || t('recipeCreate.ingredientNumber', { number: index + 1 }),
    )
  const hasServingCount =
    servings !== null && Number.isSafeInteger(servings) && servings > 0
  const canEstimate =
    enabled &&
    ingredients.length > 0 &&
    ingredients.every(
      (ingredient) =>
        ingredient.name.trim() !== '' &&
        ingredient.amount !== null &&
        Number.isFinite(ingredient.amount) &&
        ingredient.amount > 0,
    ) &&
    hasServingCount
  let incompleteMessage: string | undefined
  if (enabled && ingredients.length === 0) {
    incompleteMessage = t('recipeCreate.nutritionLookupMissingIngredients')
  } else if (enabled && !canEstimate) {
    if (!hasServingCount && missingAmountIngredients.length > 0) {
      incompleteMessage = t('recipeCreate.nutritionLookupMissingBoth', {
        ingredients: missingAmountIngredients.join(', '),
        parsed: ingredients.length - missingAmountIngredients.length,
        total: ingredients.length,
      })
    } else if (!hasServingCount) {
      incompleteMessage = t('recipeCreate.nutritionLookupMissingServings', {
        total: ingredients.length,
      })
    } else if (missingAmountIngredients.length > 0) {
      incompleteMessage = t('recipeCreate.nutritionLookupMissingAmounts', {
        ingredients: missingAmountIngredients.join(', '),
        parsed: ingredients.length - missingAmountIngredients.length,
        total: ingredients.length,
      })
    }
  }
  const requestKey = JSON.stringify([ingredients, servings])
  const status: RecipeNutritionLookupStatus = !canEstimate
    ? 'incomplete'
    : lookupState?.key === requestKey
      ? lookupState.status
      : 'loading'
  const errorMessage =
    status === 'error' && lookupState?.key === requestKey
      ? lookupState.errorMessage
      : undefined

  useEffect(() => {
    let active = true
    if (!enabled) return
    onChangeRef.current({ ...EMPTY_RECIPE_NUTRITION })
    if (!canEstimate || servings === null) return

    const timeout = window.setTimeout(() => {
      setLookupState({ key: requestKey, status: 'loading' })
      void estimateNutrition({
        variables: { ingredients, servings },
      }).then(
        ({ data, error }) => {
          if (!active) return
          if (data?.estimateRecipeNutrition) {
            onChangeRef.current(data.estimateRecipeNutrition)
            setLookupState({ key: requestKey, status: 'ready' })
          } else {
            setLookupState({
              key: requestKey,
              status: 'error',
              errorMessage: error?.message,
            })
          }
        },
        (error: unknown) => {
          if (!active) return
          setLookupState({
            key: requestKey,
            status: 'error',
            errorMessage: error instanceof Error ? error.message : undefined,
          })
        },
      )
    }, 700)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [
    canEstimate,
    enabled,
    estimateNutrition,
    ingredients,
    requestKey,
    servings,
  ])

  return { status, errorMessage, incompleteMessage }
}
