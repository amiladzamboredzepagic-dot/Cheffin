import { useState } from 'react'
import { dateKey } from '../calendarDates'
import type { Meal, MealPlannerRecipe } from '../mealPlanner.data'
import {
  useAiMealPlanMutations,
  type AiMealPlanSuggestion,
} from './useAiMealPlanMutations'

export function useAiMealPlanGenerator(week: Date[]) {
  const [generationError, setGenerationError] = useState(false)
  const [applicationError, setApplicationError] = useState(false)
  const [regenerationError, setRegenerationError] = useState<
    'failed' | 'no-alternative' | null
  >(null)
  const [removedSuggestions, setRemovedSuggestions] = useState<
    Record<string, string>
  >({})
  const [suggestions, setSuggestions] = useState<AiMealPlanSuggestion[] | null>(
    null,
  )
  const [previewWeek, setPreviewWeek] = useState<{
    startDate: string
    endDate: string
  } | null>(null)
  const [generatedMealCount, setGeneratedMealCount] = useState<number | null>(
    null,
  )
  const { previewAiMealPlan, applyAiMealPlan, previewLoading, applyLoading } =
    useAiMealPlanMutations()

  async function handleGenerate() {
    setGenerationError(false)
    setApplicationError(false)
    setRegenerationError(null)
    setRemovedSuggestions({})
    setGeneratedMealCount(null)
    try {
      const startDate = dateKey(week[0])
      const endDate = dateKey(week[6])
      const result = await previewAiMealPlan(startDate, endDate)
      setGeneratedMealCount(result.length === 0 ? 0 : null)
      setPreviewWeek({ startDate, endDate })
      setSuggestions(result.length === 0 ? null : result)
    } catch (error) {
      console.error('Failed to generate an AI meal plan:', error)
      setGenerationError(true)
    }
  }

  async function handleApply() {
    if (!previewWeek || !suggestions?.length) return
    setApplicationError(false)
    try {
      const addedCount = await applyAiMealPlan(
        previewWeek.startDate,
        previewWeek.endDate,
        suggestions.map(({ date, meal, recipeId }) => ({
          date,
          meal,
          recipeId,
        })),
      )
      setSuggestions(null)
      setGeneratedMealCount(addedCount)
    } catch (error) {
      console.error('Failed to apply the AI meal plan:', error)
      setApplicationError(true)
    }
  }

  function removeSuggestion(recipeId: string, date: string, meal: string) {
    setRegenerationError(null)
    setRemovedSuggestions((current) => ({
      ...current,
      [`${date}:${meal}`]: recipeId,
    }))
    setSuggestions(
      (current) =>
        current?.filter(
          (suggestion) =>
            suggestion.recipeId !== recipeId ||
            suggestion.date !== date ||
            suggestion.meal !== meal,
        ) ?? null,
    )
  }

  function addManualSuggestion(
    date: Date,
    meal: Meal,
    recipe: MealPlannerRecipe,
  ) {
    const dateString = dateKey(date)
    const slot = `${dateString}:${meal}`
    setRegenerationError(null)
    setSuggestions((current) => {
      if (!current) return current
      return [
        ...current.filter(
          (suggestion) =>
            suggestion.date !== dateString || suggestion.meal !== meal,
        ),
        {
          date: dateString,
          meal,
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          prepTimeMinutes: recipe.prepTimeMinutes,
          servings: recipe.servings,
          imageUrl:
            recipe.photoBase64 && recipe.photoContentType
              ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
              : recipe.imageUrl,
        },
      ]
    })
    setRemovedSuggestions((current) => {
      const updated = { ...current }
      delete updated[slot]
      return updated
    })
  }

  async function regenerateSuggestion(date: Date, meal: Meal) {
    const dateString = dateKey(date)
    const slot = `${dateString}:${meal}`
    const recipeId = removedSuggestions[slot]
    if (!previewWeek || !recipeId || previewLoading || applyLoading) return
    setRegenerationError(null)
    try {
      const result = await previewAiMealPlan(
        previewWeek.startDate,
        previewWeek.endDate,
        { date: dateString, meal, recipeId },
      )
      if (result.length !== 1) {
        if (result.length === 0) {
          setRegenerationError('no-alternative')
          return
        }
        throw new Error(
          'Generating a replacement returned multiple suggestions',
        )
      }
      setSuggestions((current) => (current ? [...current, result[0]] : current))
      setRemovedSuggestions((current) => {
        const updated = { ...current }
        delete updated[slot]
        return updated
      })
    } catch (error) {
      console.error('Failed to generate a replacement suggestion:', error)
      setRegenerationError('failed')
    }
  }

  function closePreview() {
    if (!applyLoading && !previewLoading) {
      setSuggestions(null)
      setApplicationError(false)
      setRegenerationError(null)
      setRemovedSuggestions({})
    }
  }

  return {
    generationError,
    applicationError,
    regenerationError,
    removedSuggestions,
    suggestions,
    generatedMealCount,
    previewLoading,
    applyLoading,
    handleGenerate,
    handleApply,
    removeSuggestion,
    addManualSuggestion,
    regenerateSuggestion,
    closePreview,
  }
}
