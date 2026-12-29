import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('USDA nutrition starts read-only and shows a section edit control', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })

  try {
    const { default: i18n } = await server.ssrLoadModule('/src/i18n/index.ts')
    await i18n.changeLanguage('en')
    const { RecipeNutritionSection } = await server.ssrLoadModule(
      '/src/features/recipes/create/components/manual/RecipeNutritionSection.tsx',
    )
    const markup = renderToStaticMarkup(
      createElement(RecipeNutritionSection, {
        values: {
          caloriesKcal: 100,
          proteinG: 5,
          carbohydratesG: 10,
          fiberG: 2,
          fatG: 3,
          sodiumMg: 20,
          source: 'usda_food_data_central',
        },
        status: 'ready',
        onChange: () => {},
      }),
    )

    assert.match(markup, /aria-label="Edit nutrition values"/)
    assert.match(markup, /USDA FoodData Central/)
    assert.equal((markup.match(/disabled=""/g) ?? []).length, 6)
  } finally {
    await server.close()
  }
})
