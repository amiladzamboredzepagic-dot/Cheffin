import { gql, type TypedDocumentNode } from '@apollo/client'
import { useMutation } from '@apollo/client/react'

interface GenerateAiMealPlanVariables {
  startDate: string
  endDate: string
}

const GENERATE_AI_MEAL_PLAN = gql`
  mutation GenerateAiMealPlan($startDate: String!, $endDate: String!) {
    generateAiMealPlan(startDate: $startDate, endDate: $endDate)
  }
` as TypedDocumentNode<
  { generateAiMealPlan: number },
  GenerateAiMealPlanVariables
>

export function useGenerateAiMealPlanMutation() {
  const [mutate, { loading }] = useMutation(GENERATE_AI_MEAL_PLAN, {
    refetchQueries: ['MyMealPlan'],
    awaitRefetchQueries: true,
  })

  const generateAiMealPlan = async (startDate: string, endDate: string) => {
    const result = await mutate({
      variables: { startDate, endDate },
    })
    if (result.data?.generateAiMealPlan === undefined) {
      throw new Error('Generating an AI meal plan returned no result')
    }
    return result.data.generateAiMealPlan
  }

  return { generateAiMealPlan, loading }
}
