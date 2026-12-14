import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'

const CLEAR_MEAL_PLAN = gql`
  mutation ClearMealPlan($startDate: String!, $endDate: String!) {
    clearMealPlan(startDate: $startDate, endDate: $endDate)
  }
` as TypedDocumentNode<
  { clearMealPlan: number },
  { startDate: string; endDate: string }
>

export function useClearMealPlanMutation() {
  const [mutate, { loading }] = useMutation(CLEAR_MEAL_PLAN, {
    refetchQueries: ['MyMealPlan'],
    awaitRefetchQueries: true,
  })

  async function clearMealPlan(startDate: string, endDate: string) {
    const result = await mutate({ variables: { startDate, endDate } })
    if (result.data?.clearMealPlan === undefined) {
      throw new Error('Clearing the meal plan returned no result')
    }
  }

  return { clearMealPlan, loading }
}
