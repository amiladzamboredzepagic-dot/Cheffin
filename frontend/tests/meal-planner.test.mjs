import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { createServer } from 'vite'
import {
  addDays,
  addMonths,
  dateKey,
  monthDates,
  weekDates,
} from '../src/features/meal-planner/calendarDates.ts'

test('calendar dates cross month and year boundaries on Monday-based weeks', () => {
  assert.deepEqual(weekDates(new Date(2027, 0, 1)).map(dateKey), [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ])
  assert.equal(dateKey(addDays(new Date(2026, 11, 31), 1)), '2027-01-01')
  assert.equal(dateKey(addMonths(new Date(2024, 0, 31), 1)), '2024-02-29')
  assert.equal(dateKey(addMonths(new Date(2025, 0, 31), 1)), '2025-02-28')
  assert.equal(dateKey(addMonths(new Date(2026, 0, 31), -1)), '2025-12-31')
})

test('month grid includes complete weeks without skipping dates', () => {
  const days = monthDates(new Date(2026, 1, 15))
  assert.equal(days.length, 35)
  assert.equal(dateKey(days[0]), '2026-01-26')
  assert.equal(dateKey(days.at(-1)), '2026-03-01')
  assert.equal(monthDates(new Date(2026, 2, 1)).length, 42)
  assert.equal(monthDates(new Date(2021, 1, 1)).length, 28)
})

test('meal picker filters user-owned recipes inside the selected collection', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })

  try {
    const { filterMealPlannerRecipes } = await server.ssrLoadModule(
      '/src/features/meal-planner/mealPlanner.data.ts',
    )
    const ownRecipe = {
      id: 'my-recipe',
      title: 'Family pasta',
      description: 'A quick dinner',
      ingredients: ['pasta'],
      steps: ['boil'],
      collectionId: 'collection-1',
      mealType: 'dinner',
    }
    const unrelatedRecipe = {
      ...ownRecipe,
      id: 'other-recipe',
      collectionId: 'collection-2',
    }

    assert.deepEqual(
      filterMealPlannerRecipes(
        [ownRecipe, unrelatedRecipe],
        'collection-1',
        'pasta',
        'en',
      ).map(({ id }) => id),
      ['my-recipe'],
    )
    assert.deepEqual(
      filterMealPlannerRecipes([ownRecipe], null, '', 'en', 'breakfast'),
      [],
    )
  } finally {
    await server.close()
  }
})

test('calendar renders active navigation and no shopping list', async () => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable((observer) => {
          observer.next({ data: { myMealPlan: [] } })
          observer.complete()
        }),
    ),
  })
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
  })

  try {
    const { default: i18n } = await server.ssrLoadModule('/src/i18n/index.ts')
    await i18n.changeLanguage('en')
    const { createAppTheme } = await server.ssrLoadModule('/src/theme/index.ts')
    const { MealPlannerToolbar } = await server.ssrLoadModule(
      '/src/features/meal-planner/components/MealPlannerToolbar.tsx',
    )
    for (const mode of ['light', 'dark']) {
      const theme = createAppTheme(mode)
      const buttonMarkup = renderToStaticMarkup(
        createElement(
          ThemeProvider,
          { theme },
          createElement(MealPlannerToolbar, {
            view: 'week',
            selectedDate: new Date(2026, 10, 4),
            week: weekDates(new Date(2026, 10, 4)),
            onMovePeriod: () => {},
            onToday: () => {},
            onViewChange: () => {},
          }),
        ),
      ).toLowerCase()
      assert.ok(
        buttonMarkup.includes(
          `border-color:${theme.palette.primary.main.toLowerCase()}`,
        ),
      )
      assert.ok(
        buttonMarkup.includes(
          `color:${theme.palette.primary.main.toLowerCase()}`,
        ),
      )
    }
    const { MealPlannerPage } = await server.ssrLoadModule(
      '/src/features/meal-planner/MealPlannerPage.tsx',
    )
    const markup = renderToStaticMarkup(
      createElement(ApolloProvider, { client }, createElement(MealPlannerPage)),
    )

    assert.match(markup, /aria-label="Previous week"/)
    assert.match(markup, /aria-label="Next week"/)
    assert.match(markup, /aria-label="Calendar view"/)
    assert.match(markup, /Generate with AI/)
    assert.doesNotMatch(markup, /Meal preferences \(optional\)/)
    assert.doesNotMatch(markup, /Breakfast style/)
    assert.doesNotMatch(markup, /Dinner preference/)
    assert.match(markup, /disabled=""[^>]*>[^<]*(?:<[^>]+>)*.*Clear all meals/)
    assert.ok(
      markup.indexOf('aria-label="Generate with AI"') <
        markup.indexOf('Clear all meals') &&
        markup.indexOf('Clear all meals') <
          markup.indexOf('aria-label="Meal planner calendar"'),
    )
    assert.doesNotMatch(markup, /shopping list/i)

    const { AiMealPlanPreferences } = await server.ssrLoadModule(
      '/src/features/meal-planner/components/AiMealPlanPreferences.tsx',
    )
    const preferencesMarkup = renderToStaticMarkup(
      createElement(
        ThemeProvider,
        { theme: createAppTheme('light') },
        createElement(AiMealPlanPreferences, {
          preferences: {
            breakfastStyle: null,
            lunchPreference: null,
            dinnerPreference: null,
            allergies: [],
            dietaryPattern: null,
          },
          options: {
            title: 'Meal preferences (optional)',
            description:
              'Preferences guide suggestions; results depend on your recipes.',
            breakfastLabel: 'Breakfast style',
            lunchLabel: 'Lunch preference',
            dinnerLabel: 'Dinner preference',
            allergiesLabel: 'Allergies to exclude',
            allergiesNoneLabel: 'No allergies selected',
            allergySafetyNote:
              'AI suggestions are not guaranteed allergen-safe.',
            dietaryPatternLabel: 'Dietary pattern',
            noneLabel: 'No preference',
            breakfastStyles: [
              { value: 'sweet', label: 'Sweet' },
              { value: 'savory', label: 'Savory' },
            ],
            proteinPreferences: [
              { value: 'chicken', label: 'Chicken' },
              { value: 'beef', label: 'Beef' },
              { value: 'fish', label: 'Fish' },
              { value: 'vegetarian', label: 'Vegetarian' },
            ],
            allergies: [
              { value: 'milk', label: 'Milk/Dairy' },
              { value: 'eggs', label: 'Eggs' },
              { value: 'fish', label: 'Fish' },
              { value: 'shellfish', label: 'Shellfish' },
              { value: 'peanut', label: 'Peanuts' },
              { value: 'tree_nuts', label: 'Tree nuts' },
              { value: 'wheat_gluten', label: 'Wheat/Gluten' },
              { value: 'soy', label: 'Soy' },
              { value: 'sesame', label: 'Sesame' },
            ],
            dietaryPatterns: [
              { value: 'omnivore', label: 'Omnivore' },
              { value: 'vegetarian', label: 'Vegetarian' },
              { value: 'vegan', label: 'Vegan' },
              { value: 'pescatarian', label: 'Pescatarian' },
            ],
          },
          onChange: () => {},
          disabled: false,
        }),
      ),
    )
    assert.match(preferencesMarkup, /Meal preferences \(optional\)/)
    assert.match(preferencesMarkup, /Breakfast style/)
    assert.match(preferencesMarkup, /Lunch preference/)
    assert.match(preferencesMarkup, /Dinner preference/)
    assert.match(preferencesMarkup, /Allergies to exclude/)
    assert.match(preferencesMarkup, /not guaranteed allergen-safe/)
    assert.match(preferencesMarkup, /Dietary pattern/)

    const { MealPlannerWeekView } = await server.ssrLoadModule(
      '/src/features/meal-planner/components/MealPlannerWeekView.tsx',
    )
    const { MealPlannerMonthView } = await server.ssrLoadModule(
      '/src/features/meal-planner/components/MealPlannerMonthView.tsx',
    )
    const selectedDate = new Date(2026, 10, 4)
    const week = weekDates(selectedDate)
    const toolbarMarkup = renderToStaticMarkup(
      createElement(MealPlannerToolbar, {
        view: 'week',
        selectedDate,
        week,
        onMovePeriod: () => {},
        onToday: () => {},
        onViewChange: () => {},
      }),
    )
    assert.doesNotMatch(toolbarMarkup, /Clear all meals/)
    assert.doesNotMatch(toolbarMarkup, / disabled=""/)
    const plannedMeals = {
      '2026-11-04': {
        breakfast: {
          id: 'recipe-1',
          title: 'Family soup',
          prepTimeMinutes: 20,
          servings: 2,
          imageUrl: null,
          photoBase64: null,
          photoContentType: null,
        },
      },
    }
    const weekMarkup = renderToStaticMarkup(
      createElement(MealPlannerWeekView, {
        days: week,
        today: selectedDate,
        plannedMeals,
        onAddMeal: () => {},
        onViewRecipe: () => {},
        onRemoveMeal: () => {},
        removingMeal: false,
      }),
    )
    const monthMarkup = renderToStaticMarkup(
      createElement(MealPlannerMonthView, {
        days: monthDates(selectedDate),
        week,
        selectedDate,
        today: selectedDate,
        plannedMeals: {},
        onSelectDate: () => {},
      }),
    )
    assert.equal((weekMarkup.match(/Add meal/g) ?? []).length, 27)
    assert.equal((weekMarkup.match(/<button/g) ?? []).length, 29)
    assert.equal((weekMarkup.match(/role="listitem"/g) ?? []).length, 7)
    assert.match(weekMarkup, /aria-label="View Family soup"/)
    assert.match(
      weekMarkup,
      /aria-label="Remove Family soup from the meal plan"/,
    )
    assert.match(weekMarkup, /Family soup/)
    assert.match(weekMarkup, /Dessert/)
    assert.doesNotMatch(weekMarkup + monthMarkup, /quinoa|salmon|pesto|toast/i)
    assert.doesNotMatch(weekMarkup + monthMarkup, /<img /)

    const previewMarkup = renderToStaticMarkup(
      createElement(MealPlannerWeekView, {
        days: week,
        today: selectedDate,
        plannedMeals: {
          '2026-11-04': {
            breakfast: plannedMeals['2026-11-04'].breakfast,
            lunch: {
              ...plannedMeals['2026-11-04'].breakfast,
              id: 'ai-recipe',
              title: 'AI suggested lunch',
            },
          },
        },
        onAddMeal: () => {},
        onViewRecipe: () => {},
        onRemoveMeal: () => {},
        removingMeal: false,
        previewMode: true,
        suggestedSlots: new Set(['2026-11-04:lunch']),
      }),
    )
    assert.match(previewMarkup, /AI suggestion/)
    assert.match(previewMarkup, /AI suggested lunch/)
    assert.match(
      previewMarkup,
      /aria-label="Remove AI suggested lunch from the meal plan"/,
    )
    assert.doesNotMatch(
      previewMarkup,
      /aria-label="Remove Family soup from the meal plan"/,
    )
    assert.doesNotMatch(previewMarkup, /Add meal/)

    const { AiMealPlanPreviewCalendar } = await server.ssrLoadModule(
      '/src/features/meal-planner/components/AiMealPlanPreviewCalendar.tsx',
    )
    const replacementMarkup = renderToStaticMarkup(
      createElement(AiMealPlanPreviewCalendar, {
        week: [selectedDate],
        today: selectedDate,
        plannedMeals,
        suggestions: [],
        applying: false,
        regenerating: false,
        regenerableSlots: new Set(),
        onViewRecipe: () => {},
        onRemoveSuggestion: () => {},
        onRegenerate: () => {},
        onAddMeal: () => {},
      }),
    )
    assert.equal((replacementMarkup.match(/Suggest another/g) ?? []).length, 6)
    assert.match(replacementMarkup, /Suggest another Lunch for/)
    assert.match(replacementMarkup, /Choose a recipe/)
    assert.match(replacementMarkup, /aria-label="Choose a recipe for Lunch on/)
    assert.doesNotMatch(replacementMarkup, /Add meal/)
    assert.doesNotMatch(replacementMarkup, /No meal planned/)

    const { AuthContext } = await server.ssrLoadModule(
      '/src/context/auth-context.ts',
    )
    const { Navbar } = await server.ssrLoadModule(
      '/src/features/navigation/components/Navbar.tsx',
    )
    const { AppRoutes } = await server.ssrLoadModule(
      '/src/features/routing/AppRoutes.tsx',
    )
    const renderAs = (isAuthenticated, component) =>
      renderToStaticMarkup(
        createElement(
          ApolloProvider,
          { client },
          createElement(
            MemoryRouter,
            { initialEntries: ['/meal-planner'] },
            createElement(
              AuthContext.Provider,
              {
                value: {
                  isAuthenticated,
                  accessToken: isAuthenticated ? 'test-token' : null,
                  firstName: null,
                  lastName: null,
                  profileImage: null,
                  isAdmin: false,
                  logout: () => {},
                  requireAuthentication: () => {},
                },
              },
              component,
            ),
          ),
        ),
      )
    const navbar = createElement(Navbar, {
      onLogin: () => {},
      onCreateAccount: () => {},
    })
    assert.doesNotMatch(renderAs(false, navbar), /href="\/meal-planner"/)
    assert.match(renderAs(true, navbar), /href="\/meal-planner"/)
    assert.doesNotMatch(
      renderAs(false, createElement(AppRoutes)),
      /id="meal-planner-heading"/,
    )
    assert.match(
      renderAs(true, createElement(AppRoutes)),
      /id="meal-planner-heading"/,
    )
  } finally {
    await server.close()
  }
})
