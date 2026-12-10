import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { PlannedMealEntry } from '../mealPlanner.data'

interface MyMealPlanVariables {
  startDate: string
  endDate: string
}

interface MyMealPlanData {
  myMealPlan: PlannedMealEntry[]
}

export const MY_MEAL_PLAN = gql`
  query MyMealPlan($startDate: String!, $endDate: String!) {
    myMealPlan(startDate: $startDate, endDate: $endDate) {
      date
      meal
      recipe {
        id
        title
        prepTimeMinutes
        servings
        imageUrl
        photoContentType
        photoBase64
      }
    }
  }
` as TypedDocumentNode<MyMealPlanData, MyMealPlanVariables>

export function useMyMealPlanQuery(startDate: string, endDate: string) {
  const { data, loading, error } = useQuery(MY_MEAL_PLAN, {
    variables: { startDate, endDate },
    fetchPolicy: 'network-only',
  })

  return {
    plannedMeals: data?.myMealPlan ?? [],
    loading,
    error,
  }
}
