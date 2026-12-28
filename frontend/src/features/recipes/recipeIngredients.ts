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

const INGREDIENT_UNITS = new Set([
  'g',
  'gr',
  'gr.',
  'gram',
  'grams',
  'kg',
  'kilogram',
  'kilograms',
  'mg',
  'ml',
  'milliliter',
  'milliliters',
  'l',
  'liter',
  'liters',
  'litre',
  'litres',
  'cup',
  'cups',
  'tsp',
  'teaspoon',
  'teaspoons',
  'tl',
  'teelöffel',
  'tbsp',
  'tablespoon',
  'tablespoons',
  'el',
  'esslöffel',
  'tasse',
  'tassen',
  'oz',
  'ounce',
  'ounces',
  'lb',
  'lbs',
  'pound',
  'pounds',
  'clove',
  'cloves',
  'slice',
  'slices',
  'piece',
  'pieces',
  'whole',
  'each',
  'ea',
  'unit',
  'units',
  'can',
  'cans',
  'package',
  'packages',
  'packet',
  'packets',
  'pinch',
  'pinches',
  'bunch',
  'bunches',
  'stick',
  'sticks',
  'head',
  'heads',
  'sprig',
  'sprigs',
  'dash',
  'dashes',
  'jar',
  'jars',
  'tin',
  'tins',
  'bottle',
  'bottles',
  'stück',
  'stuck',
  'zehe',
  'zehen',
  'scheibe',
  'scheiben',
  'dose',
  'dosen',
  'packung',
  'packungen',
  'prise',
  'prisen',
  'bund',
  'stange',
  'glas',
  'gläser',
  'šolja',
  'šolje',
  'šoljica',
  'kašika',
  'kašike',
  'kašičica',
  'kašičice',
  'komad',
  'komada',
  'češanj',
  'češnjevi',
  'kriška',
  'kriške',
  'limenka',
  'konzerva',
  'pakovanje',
  'pakovanja',
  'prstohvat',
  'veza',
  'štapić',
  'štapići',
])

const LEADING_AMOUNT = /^(\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?)(\s*)(.+)$/

export function toRecipeIngredientDraft(
  ingredient: RecipeIngredient,
): RecipeIngredientDraft {
  return {
    name: ingredient.name,
    amount: ingredient.amount === null ? '' : String(ingredient.amount),
    unit: ingredient.unit ?? '',
  }
}

export function parseRecipeIngredientText(
  value: string,
): RecipeIngredientDraft {
  const rawName = value.trim()
  const match = rawName.match(LEADING_AMOUNT)
  if (!match) {
    return { name: rawName, amount: '', unit: '' }
  }

  const amountParts = match[1].split(/\s+/)
  const fraction = amountParts.length > 1 ? amountParts[1] : amountParts[0]
  const [numerator, denominator] = fraction.split('/')
  const amount =
    amountParts.length > 1
      ? Number(amountParts[0]) + Number(numerator) / Number(denominator)
      : denominator
        ? Number(numerator) / Number(denominator)
        : Number(numerator)

  if (!Number.isFinite(amount) || amount <= 0) {
    return { name: rawName, amount: '', unit: '' }
  }

  const remainder = match[3].trim()
  const unitMatch = remainder.match(/^(\S+)(?:\s+|$)(.*)$/)
  const hasUnit =
    unitMatch !== null && INGREDIENT_UNITS.has(unitMatch[1].toLowerCase())
  if (match[2] === '' && !hasUnit) {
    return { name: rawName, amount: '', unit: '' }
  }
  const name = (hasUnit ? unitMatch[2] : remainder)
    .trim()
    .replace(/^of\s+/i, '')
  if (!name) {
    return { name: rawName, amount: '', unit: '' }
  }

  return {
    name,
    amount: String(amount),
    unit: hasUnit ? unitMatch[1] : '',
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

export function formatRecipeIngredientDraft(
  ingredient: RecipeIngredientDraft,
): string {
  const amount = ingredient.amount.trim()
  return formatRecipeIngredient({
    name: ingredient.name.trim(),
    amount: amount === '' ? null : Number(amount),
    unit: ingredient.unit.trim() || null,
  })
}

export function areRecipeIngredientDraftsValid(
  drafts: RecipeIngredientDraft[],
): boolean {
  return drafts.every((ingredient) => {
    const hasAnyValue =
      ingredient.name.trim() !== '' ||
      ingredient.amount.trim() !== '' ||
      ingredient.unit.trim() !== ''
    const amount = Number(ingredient.amount)
    return (
      !hasAnyValue ||
      (ingredient.name.trim() !== '' &&
        (ingredient.amount.trim() === '' ||
          (Number.isFinite(amount) && amount > 0)))
    )
  })
}
