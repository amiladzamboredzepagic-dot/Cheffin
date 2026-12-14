import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'
import type { Meal } from '../mealPlanner.data'

export interface AiMealPlanSuggestion {
  date: string
  meal: Meal
  recipeId: string
  recipeTitle: string
  prepTimeMinutes: number
  servings: number
  imageUrl: string | null
}

interface MealPlanVariables {
  startDate: string
  endDate: string
  replacement?: {
    date: string
    meal: Meal
    recipeId: string
  }
}

interface ApplyAiMealPlanVariables extends MealPlanVariables {
  assignments: Array<{
    date: string
    meal: Meal
    recipeId: string
  }>
}

const PREVIEW_AI_MEAL_PLAN = gql`
  mutation PreviewAiMealPlan(
    $startDate: String!
    $endDate: String!
    $replacement: AiMealPlanSelection
  ) {
    previewAiMealPlan(
      startDate: $startDate
      endDate: $endDate
      replacement: $replacement
    ) {
      date
      meal
      recipeId
      recipeTitle
      prepTimeMinutes
      servings
      imageUrl
    }
  }
` as TypedDocumentNode<
  { previewAiMealPlan: AiMealPlanSuggestion[] },
  MealPlanVariables
>

const APPLY_AI_MEAL_PLAN = gql`
  mutation ApplyAiMealPlan(
    $startDate: String!
    $endDate: String!
    $assignments: [AiMealPlanSelection!]!
  ) {
    applyAiMealPlan(
      startDate: $startDate
      endDate: $endDate
      assignments: $assignments
    )
  }
` as TypedDocumentNode<{ applyAiMealPlan: number }, ApplyAiMealPlanVariables>

export function useAiMealPlanMutations() {
  const [previewMutation, { loading: previewLoading }] =
    useMutation(PREVIEW_AI_MEAL_PLAN)
  const [applyMutation, { loading: applyLoading }] = useMutation(
    APPLY_AI_MEAL_PLAN,
    {
      refetchQueries: ['MyMealPlan'],
      awaitRefetchQueries: true,
    },
  )

  const previewAiMealPlan = async (
    startDate: string,
    endDate: string,
    replacement?: MealPlanVariables['replacement'],
  ) => {
    const result = await previewMutation({
      variables: { startDate, endDate, replacement },
    })
    if (!result.data?.previewAiMealPlan) {
      throw new Error('Generating an AI meal plan returned no result')
    }
    return result.data.previewAiMealPlan
  }

  const applyAiMealPlan = async (
    startDate: string,
    endDate: string,
    assignments: ApplyAiMealPlanVariables['assignments'],
  ) => {
    const result = await applyMutation({
      variables: { startDate, endDate, assignments },
    })
    if (result.data?.applyAiMealPlan === undefined) {
      throw new Error('Applying an AI meal plan returned no result')
    }
    return result.data.applyAiMealPlan
  }

  return {
    previewAiMealPlan,
    applyAiMealPlan,
    previewLoading,
    applyLoading,
  }
}
