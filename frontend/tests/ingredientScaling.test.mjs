import assert from 'node:assert/strict'
import test from 'node:test'
import { scaleIngredient } from '../src/features/recipes/detail/ingredientScaling.utils.ts'

const ingredient = (name) => ({ id: 'ingredient', name })

test('scales common quantities without changing the saved ingredient', () => {
  const cases = [
    ['2 cups flour', 2, '4 cups flour'],
    ['1.5 cups flour', 4, '6 cups flour'],
    ['0,5 l milk', 3, '1,5 l milk'],
    ['1/3 cup oil', 2, '2/3 cup oil'],
    ['1 1/2 cups flour', 3, '4 1/2 cups flour'],
    ['1½ cups flour', 2, '3 cups flour'],
    ['1 ½ cups flour', 3, '4 1/2 cups flour'],
    ['⅙ cup oil', 2, '1/3 cup oil'],
    ['1–2 eggs', 4, '4–8 eggs'],
    ['200g flour', 2, '400g flour'],
    ['2 (400g) cans tomatoes', 3, '6 (400g) cans tomatoes'],
  ]

  for (const [name, multiplier, expected] of cases) {
    const original = ingredient(name)
    const result = scaleIngredient(original, multiplier)
    assert.equal(result.ingredient.name, expected, name)
    assert.equal(result.unscaled, false, name)
    assert.equal(original.name, name)
  }
})

test('leaves unclear quantities unchanged and marks them for the notice', () => {
  for (const name of [
    'Salt to taste',
    'a handful of herbs',
    '1/0 cups sugar',
    '1,000 g flour',
    '2% milk',
    '1 onion and 2 tomatoes',
    '1 cup flour (120 g)',
    '2 (400g) cans tomatoes (800g total)',
    '00 flour',
  ]) {
    assert.deepEqual(scaleIngredient(ingredient(name), 2), {
      ingredient: ingredient(name),
      unscaled: true,
    })
  }
})

test('restores original notation at 1x and scales structured amounts', () => {
  assert.equal(
    scaleIngredient(ingredient('½ cup oil'), 1).ingredient.name,
    '½ cup oil',
  )
  const original = { id: 'x', name: 'Flour', amount: 0.5, unit: 'cup' }
  assert.deepEqual(scaleIngredient(original, 4), {
    ingredient: { ...original, amount: 2 },
    unscaled: false,
  })
  assert.equal(original.amount, 0.5)
})
