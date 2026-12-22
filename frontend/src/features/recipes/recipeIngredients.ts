export interface RecipeIngredient {
  name: string
  amount: number | null
  unit: string | null
}

export interface RecipeIngredientDraft {
  name: string
  amount: string
  unit: string
}

export const EMPTY_RECIPE_INGREDIENT: RecipeIngredientDraft = {
  name: '',
  amount: '',
  unit: '',
}

export function toRecipeIngredientDraft(
  ingredient: RecipeIngredient,
): RecipeIngredientDraft {
  return {
    name: ingredient.name,
    amount: ingredient.amount === null ? '' : String(ingredient.amount),
    unit: ingredient.unit ?? '',
  }
}

export function toRecipeIngredientInputs(
  drafts: RecipeIngredientDraft[],
): RecipeIngredient[] {
  return drafts
    .filter((ingredient) => ingredient.name.trim() !== '')
    .map((ingredient) => ({
      name: ingredient.name.trim(),
      amount:
        ingredient.amount.trim() === '' ? null : Number(ingredient.amount),
      unit: ingredient.unit.trim() || null,
    }))
}

export function formatRecipeIngredient(ingredient: RecipeIngredient): string {
  return [ingredient.amount, ingredient.unit, ingredient.name]
    .filter((part) => part !== null && part !== '')
    .join(' ')
}
