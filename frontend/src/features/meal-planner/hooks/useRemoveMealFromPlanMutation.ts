import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'
import type { Meal } from '../mealPlanner.data'

interface RemoveMealFromPlanVariables {
  date: string
  meal: Meal
}

const REMOVE_MEAL_FROM_PLAN = gql`
  mutation RemoveMealFromPlan($date: String!, $meal: String!) {
    removeMealFromPlan(date: $date, meal: $meal)
  }
` as TypedDocumentNode<
  { removeMealFromPlan: boolean },
  RemoveMealFromPlanVariables
>

export function useRemoveMealFromPlanMutation() {
  const [mutate, { loading }] = useMutation(REMOVE_MEAL_FROM_PLAN, {
    refetchQueries: ['MyMealPlan'],
    awaitRefetchQueries: true,
  })

  const removeMealFromPlan = async (date: string, meal: Meal) => {
    const result = await mutate({
      variables: { date, meal },
    })
    if (!result.data?.removeMealFromPlan) {
      throw new Error('Removing meal from plan returned no result')
    }
  }

  return { removeMealFromPlan, loading }
}
