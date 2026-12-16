import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation, useQuery } from '@apollo/client/react'
import { useTranslation } from 'react-i18next'
import type { Meal } from '../mealPlanner.data'

export type BreakfastStyle = 'sweet' | 'savory'
export type ProteinPreference = 'chicken' | 'beef' | 'fish' | 'vegetarian'
export type MealPlanAllergy =
  | 'milk'
  | 'eggs'
  | 'fish'
  | 'shellfish'
  | 'peanut'
  | 'tree_nuts'
  | 'wheat_gluten'
  | 'soy'
  | 'sesame'

export type DietaryPattern = 'omnivore' | 'vegetarian' | 'vegan' | 'pescatarian'

export interface AiMealPlanPreferenceOption {
  value: string
  label: string
}

export interface AiMealPlanPreferenceOptions {
  title: string
  dialogDescription: string
  description: string
  breakfastLabel: string
  lunchLabel: string
  dinnerLabel: string
  allergiesLabel: string
  allergiesNoneLabel: string
  allergySafetyNote: string
  dietaryPatternLabel: string
  noneLabel: string
  breakfastStyles: Array<AiMealPlanPreferenceOption & { value: BreakfastStyle }>
  proteinPreferences: Array<
    AiMealPlanPreferenceOption & { value: ProteinPreference }
  >
  allergies: Array<AiMealPlanPreferenceOption & { value: MealPlanAllergy }>
  dietaryPatterns: Array<AiMealPlanPreferenceOption & { value: DietaryPattern }>
}

export interface AiMealPlanPreferences {
  breakfastStyle: BreakfastStyle | null
  lunchPreference: ProteinPreference | null
  dinnerPreference: ProteinPreference | null
  allergies: MealPlanAllergy[]
  dietaryPattern: DietaryPattern | null
}

export interface AiMealPlanSuggestion {
  date: string
  meal: Meal
  recipeId: string
  recipeTitle: string
  prepTimeMinutes: number
  servings: number
  imageUrl: string | null
}

interface MealPlanDateRange {
  startDate: string
  endDate: string
}

interface PreviewAiMealPlanVariables extends MealPlanDateRange {
  replacement?: {
    date: string
    meal: Meal
    recipeId?: string
  }
  preferences?: AiMealPlanPreferences
}

interface ApplyAiMealPlanVariables extends MealPlanDateRange {
  assignments: Array<{
    date: string
    meal: Meal
    recipeId: string
  }>
}

const AI_MEAL_PLAN_PREFERENCE_OPTIONS = gql`
  query AiMealPlanPreferenceOptions($language: String!) {
    aiMealPlanPreferenceOptions(language: $language) {
      title
      dialogDescription
      description
      breakfastLabel
      lunchLabel
      dinnerLabel
      allergiesLabel
      allergiesNoneLabel
      allergySafetyNote
      dietaryPatternLabel
      noneLabel
      breakfastStyles {
        value
        label
      }
      proteinPreferences {
        value
        label
      }
      allergies {
        value
        label
      }
      dietaryPatterns {
        value
        label
      }
    }
  }
` as TypedDocumentNode<
  { aiMealPlanPreferenceOptions: AiMealPlanPreferenceOptions },
  { language: string }
>

const PREVIEW_AI_MEAL_PLAN = gql`
  mutation PreviewAiMealPlan(
    $startDate: String!
    $endDate: String!
    $replacement: AiMealPlanReplacement
    $preferences: AiMealPlanPreferences
  ) {
    previewAiMealPlan(
      startDate: $startDate
      endDate: $endDate
      replacement: $replacement
      preferences: $preferences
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
  PreviewAiMealPlanVariables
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
  const { i18n } = useTranslation()
  const language = (i18n.resolvedLanguage ?? i18n.language).split('-')[0]
  const {
    data: preferenceOptionsData,
    loading: preferenceOptionsLoading,
    error: preferenceOptionsError,
  } = useQuery(AI_MEAL_PLAN_PREFERENCE_OPTIONS, {
    variables: { language },
  })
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
    options: Pick<
      PreviewAiMealPlanVariables,
      'replacement' | 'preferences'
    > = {},
  ) => {
    const result = await previewMutation({
      variables: { startDate, endDate, ...options },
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
    preferenceOptions: preferenceOptionsData?.aiMealPlanPreferenceOptions,
    preferenceOptionsLoading,
    preferenceOptionsError,
    previewLoading,
    applyLoading,
  }
}
