import type { RecipeDetailIngredient } from './recipeDetails.types'

const fractions: Record<string, [number, number]> = {
  '¼': [1, 4],
  '½': [1, 2],
  '¾': [3, 4],
  '⅓': [1, 3],
  '⅔': [2, 3],
  '⅛': [1, 8],
  '⅜': [3, 8],
  '⅝': [5, 8],
  '⅞': [7, 8],
  '⅕': [1, 5],
  '⅖': [2, 5],
  '⅗': [3, 5],
  '⅘': [4, 5],
  '⅙': [1, 6],
  '⅚': [5, 6],
  '⅐': [1, 7],
  '⅑': [1, 9],
  '⅒': [1, 10],
}

const quantity = String.raw`(?:\d+\s+\d+\/\d+|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚⅐⅑⅒]|\d+\/\d+|\d+(?:[.,]\d+)?)`
const leadingQuantities = new RegExp(
  String.raw`^(\s*)(${quantity})(?:(\s*[-–—]\s*)(${quantity}))?(?=\s|$|(?:kg|mg|ml|cl|dl|g|l|oz|lbs?)\b)`,
  'i',
)

function formatNumber(value: number, decimalComma = false): string {
  const formatted = String(Number(value.toPrecision(12)))
  return decimalComma ? formatted.replace('.', ',') : formatted
}

function scaleQuantity(value: string, multiplier: number): string | null {
  const fraction = value.match(/^(\d+)?\s*(\d+)\/(\d+)$/)
  const unicodeFraction = value.match(/^(\d*)\s*([¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚⅐⅑⅒])$/)
  if (fraction || unicodeFraction) {
    const whole = Number(fraction?.[1] || unicodeFraction?.[1] || 0)
    const [numerator, denominator] = fraction
      ? [Number(fraction[2]), Number(fraction[3])]
      : fractions[unicodeFraction?.[2] ?? '']
    if (
      !denominator ||
      !Number.isSafeInteger(numerator + whole * denominator)
    ) {
      return null
    }

    const scaled = (whole + numerator / denominator) * multiplier
    if (!Number.isFinite(scaled)) return null
    if (!Number.isInteger(multiplier)) return formatNumber(scaled)

    let scaledNumerator = (whole * denominator + numerator) * multiplier
    if (!Number.isSafeInteger(scaledNumerator)) return null
    const wholePart = Math.floor(scaledNumerator / denominator)
    scaledNumerator %= denominator
    if (!scaledNumerator) return String(wholePart)
    let divisor = scaledNumerator
    let remainder = denominator
    while (remainder) {
      ;[divisor, remainder] = [remainder, divisor % remainder]
    }
    const fractionalPart = `${scaledNumerator / divisor}/${denominator / divisor}`
    return wholePart ? `${wholePart} ${fractionalPart}` : fractionalPart
  }

  if (/^0\d/.test(value) || /^[1-9]\d*,\d{3}$/.test(value)) return null
  const number = Number(value.replace(',', '.'))
  const scaled = number * multiplier
  return Number.isFinite(scaled)
    ? formatNumber(scaled, value.includes(','))
    : null
}

export function scaleIngredient(
  ingredient: RecipeDetailIngredient,
  multiplier: number,
): { ingredient: RecipeDetailIngredient; unscaled: boolean } {
  if (ingredient.amount !== undefined) {
    const amount = ingredient.amount * multiplier
    return Number.isFinite(amount)
      ? { ingredient: { ...ingredient, amount }, unscaled: false }
      : { ingredient, unscaled: true }
  }

  const match = leadingQuantities.exec(ingredient.name)
  if (!match) return { ingredient, unscaled: true }

  const rest = ingredient.name.slice(match[0].length)
  const withoutPackageSize = rest.replace(
    /^\s*\(\s*\d+(?:[.,]\d+)?\s*(?:kg|mg|ml|cl|dl|g|l|oz|lbs?)\s*\)\s+/i,
    '',
  )
  if (/[\d¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚⅐⅑⅒]/.test(withoutPackageSize)) {
    return { ingredient, unscaled: true }
  }
  const first = scaleQuantity(match[2], multiplier)
  const second = match[4] ? scaleQuantity(match[4], multiplier) : null
  if (first === null || (match[4] && second === null)) {
    return { ingredient, unscaled: true }
  }
  if (multiplier === 1) return { ingredient, unscaled: false }

  return {
    ingredient: {
      ...ingredient,
      name: `${match[1]}${first}${match[3] ?? ''}${second ?? ''}${rest}`,
    },
    unscaled: false,
  }
}
