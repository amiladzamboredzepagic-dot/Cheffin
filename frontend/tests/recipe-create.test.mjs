import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { createServer } from 'vite'

test('manual recipes require an explicit meal type', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })

  try {
    const { default: i18n } = await server.ssrLoadModule('/src/i18n/index.ts')
    await i18n.changeLanguage('en')
    const { isManualRecipeComplete } = await server.ssrLoadModule(
      '/src/features/recipes/create/components/manual/recipeDraft.ts',
    )
    const validFields = {
      title: 'Soup',
      ingredients: ['Tomatoes'],
      prepTimeMinutes: '20',
      servings: '2',
    }
    assert.equal(
      isManualRecipeComplete({ ...validFields, mealType: null }),
      false,
    )
    assert.equal(
      isManualRecipeComplete({ ...validFields, mealType: 'lunch' }),
      true,
    )
    assert.equal(
      isManualRecipeComplete({ ...validFields, mealType: 'invalid' }),
      false,
    )

    const { WriteYourOwnRecipe } = await server.ssrLoadModule(
      '/src/features/recipes/create/components/WriteYourOwnRecipe.tsx',
    )
    const { AuthContext } = await server.ssrLoadModule(
      '/src/context/auth-context.ts',
    )
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        () =>
          new Observable((observer) => {
            observer.complete()
          }),
      ),
    })
    const renderForm = (initialRecipe) =>
      renderToStaticMarkup(
        createElement(
          ApolloProvider,
          { client },
          createElement(
            AuthContext.Provider,
            { value: { accessToken: null, loading: false } },
            createElement(WriteYourOwnRecipe, {
              selectedCollectionId: '',
              onCollectionChange: () => {},
              initialRecipe,
            }),
          ),
        ),
      )

    const newForm = renderForm()
    assert.match(newForm, /Choose a meal type \(required\)/)
    assert.match(newForm, /Nutrition per serving/)
    assert.match(newForm, /Calories \(kcal\)/)
    assert.match(newForm, /Protein \(g\)/)
    assert.match(newForm, /Sodium \(mg\)/)
    assert.equal((newForm.match(/aria-pressed="true"/g) ?? []).length, 0)

    const recipe = {
      id: 'recipe-1',
      title: 'Soup',
      description: '',
      ingredients: ['Tomatoes'],
      steps: [],
      prepTimeMinutes: 20,
      servings: 2,
      dietaryPreferences: [],
      cuisine: null,
      difficulty: null,
      imageUrl: null,
      photoContentType: null,
      photoBase64: null,
      nutrition: {
        caloriesKcal: 430,
        proteinG: 25.5,
        carbohydratesG: 48,
        fiberG: 7,
        fatG: 12,
        sodiumMg: 640,
        source: 'creator_entered',
      },
    }
    const findSaveButton = (markup) =>
      markup
        .match(/<button\b[^>]*>[\s\S]*?<\/button>/g)
        .find((button) => button.includes('Save changes'))
    assert.match(
      findSaveButton(renderForm({ ...recipe, mealType: null })),
      /disabled/,
    )
    const editForm = renderForm({ ...recipe, mealType: 'lunch' })
    assert.doesNotMatch(findSaveButton(editForm), /disabled/)
    assert.equal((editForm.match(/aria-pressed="true"/g) ?? []).length, 1)
    assert.match(editForm, /value="430"/)
    assert.match(editForm, /value="25\.5"/)
  } finally {
    await server.close()
  }
})
