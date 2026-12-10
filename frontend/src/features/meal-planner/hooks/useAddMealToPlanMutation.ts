import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'
import type { Meal } from '../mealPlanner.data'

interface AddMealToPlanVariables {
  date: string
  meal: Meal
  recipeId: string
}

const ADD_MEAL_TO_PLAN = gql`
  mutation AddMealToPlan($date: String!, $meal: String!, $recipeId: String!) {
    addMealToPlan(date: $date, meal: $meal, recipeId: $recipeId)
  }
` as TypedDocumentNode<{ addMealToPlan: boolean }, AddMealToPlanVariables>

export function useAddMealToPlanMutation() {
  const [mutate, { loading }] = useMutation(ADD_MEAL_TO_PLAN, {
    refetchQueries: ['MyMealPlan'],
    awaitRefetchQueries: true,
  })

  const addMealToPlan = async (date: string, meal: Meal, recipeId: string) => {
    const result = await mutate({
      variables: { date, meal, recipeId },
    })
    if (!result.data?.addMealToPlan) {
      throw new Error('Adding meal to plan returned no result')
    }
  }

  return { addMealToPlan, loading }
}
