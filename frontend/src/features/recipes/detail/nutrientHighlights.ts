import type { RecipeNutrition } from '../recipes.graphql'

export interface RecipeNutrientHighlight {
  nutrient: 'protein' | 'fiber' | 'fiberSource'
}

const KCAL_PER_GRAM_PROTEIN = 4
const HIGH_PROTEIN_ENERGY_PERCENT = 0.2
const HIGH_FIBER_PER_100_KCAL = 3
const SOURCE_OF_FIBER_PER_100_KCAL = 1.5

function isValidAmount(value: number | null): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function getRecipeNutrientHighlights(
  nutrition: RecipeNutrition | null | undefined,
): RecipeNutrientHighlight[] {
  if (
    !nutrition ||
    !isValidAmount(nutrition.caloriesKcal) ||
    nutrition.caloriesKcal === 0
  ) {
    return []
  }

  const highlights: RecipeNutrientHighlight[] = []

  if (
    isValidAmount(nutrition.proteinG) &&
    (nutrition.proteinG * KCAL_PER_GRAM_PROTEIN) / nutrition.caloriesKcal >=
      HIGH_PROTEIN_ENERGY_PERCENT
  ) {
    highlights.push({ nutrient: 'protein' })
  }

  if (isValidAmount(nutrition.fiberG)) {
    const fiberPer100Kcal = (nutrition.fiberG / nutrition.caloriesKcal) * 100

    if (fiberPer100Kcal >= HIGH_FIBER_PER_100_KCAL) {
      highlights.push({ nutrient: 'fiber' })
    } else if (fiberPer100Kcal >= SOURCE_OF_FIBER_PER_100_KCAL) {
      highlights.push({ nutrient: 'fiberSource' })
    }
  }

  return highlights
}
