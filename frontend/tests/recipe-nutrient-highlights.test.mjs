import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('nutrient highlights use EU energy-based claim thresholds', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })

  try {
    const { getRecipeNutrientHighlights } = await server.ssrLoadModule(
      '/src/features/recipes/detail/nutrientHighlights.ts',
    )
    const nutrition = {
      caloriesKcal: 500,
      proteinG: 25,
      carbohydratesG: null,
      fiberG: 15,
      fatG: null,
      sodiumMg: null,
      source: 'creator_entered',
    }

    assert.deepEqual(getRecipeNutrientHighlights(nutrition), [
      { nutrient: 'protein' },
      { nutrient: 'fiber' },
    ])
    assert.deepEqual(
      getRecipeNutrientHighlights({ ...nutrition, proteinG: 24.9 }),
      [{ nutrient: 'fiber' }],
    )
    assert.deepEqual(
      getRecipeNutrientHighlights({ ...nutrition, fiberG: 7.5 }),
      [{ nutrient: 'protein' }, { nutrient: 'fiberSource' }],
    )
    assert.deepEqual(
      getRecipeNutrientHighlights({
        ...nutrition,
        proteinG: 24.9,
        fiberG: 7.4,
      }),
      [],
    )
    assert.deepEqual(
      getRecipeNutrientHighlights({
        ...nutrition,
        caloriesKcal: null,
      }),
      [],
    )
    assert.deepEqual(
      getRecipeNutrientHighlights({
        ...nutrition,
        caloriesKcal: 0,
      }),
      [],
    )
    assert.deepEqual(getRecipeNutrientHighlights(null), [])
  } finally {
    await server.close()
  }
})
