export const RECIPE_ACTION = {
  SAVE: 'save',
  PUBLISH: 'publish',
} as const

export const RECIPE_FEEDBACK = {
  SAVED: 'saved',
  PUBLISHED: 'published',
  ERROR: 'error',
} as const

export type RecipeAction = (typeof RECIPE_ACTION)[keyof typeof RECIPE_ACTION]
export type RecipeFeedback =
  (typeof RECIPE_FEEDBACK)[keyof typeof RECIPE_FEEDBACK]
