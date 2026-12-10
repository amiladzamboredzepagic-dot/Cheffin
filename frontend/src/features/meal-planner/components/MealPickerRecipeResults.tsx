import { Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { RecipeCard } from '../../../components/RecipeCard'
import { Description } from '../../../components/ui/typography/Description'
import { Loading } from '../../../components/ui/feedback/Loading'
import { RecipeGrid, SectionTitle } from '../../library/LibraryPage.styles'
import type { Meal, MealPlannerRecipe } from '../mealPlanner.data'
import { MealPickerRecipeFilters } from './MealPickerRecipeFilters'
import { PickerSection } from './MealPickerDialog.styles'

interface MealPickerRecipeResultsProps {
  recipes: MealPlannerRecipe[]
  loading: boolean
  savedRecipesError: boolean
  myRecipesError: boolean
  query: string
  selectedMealType: Meal | null
  hasSelectedCollection: boolean
  onQueryChange: (query: string) => void
  onMealTypeChange: (mealType: Meal | null) => void
  onSelect: (recipe: MealPlannerRecipe) => void
}

export function MealPickerRecipeResults({
  recipes,
  loading,
  savedRecipesError,
  myRecipesError,
  query,
  selectedMealType,
  hasSelectedCollection,
  onQueryChange,
  onMealTypeChange,
  onSelect,
}: MealPickerRecipeResultsProps) {
  const { t } = useTranslation()

  return (
    <PickerSection aria-labelledby="meal-picker-saved-recipes">
      <SectionTitle id="meal-picker-saved-recipes">
        {t('mealPlanner.availableRecipes')}
      </SectionTitle>
      <MealPickerRecipeFilters
        query={query}
        selectedMealType={selectedMealType}
        onQueryChange={onQueryChange}
        onMealTypeChange={onMealTypeChange}
      />
      {myRecipesError && (
        <Alert severity="warning">{t('library.recipesError')}</Alert>
      )}
      {loading ? (
        <Loading label={t('library.loadingSavedRecipes')} />
      ) : savedRecipesError ? (
        <Alert severity="error">{t('library.savedRecipesError')}</Alert>
      ) : recipes.length > 0 ? (
        <RecipeGrid>
          {recipes.map((recipe) => (
            <RecipeCard
              key={`${'isPrivate' in recipe ? 'mine' : 'saved'}-${recipe.id}`}
              title={recipe.title}
              imageUrl={
                recipe.photoBase64 && recipe.photoContentType
                  ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
                  : (recipe.imageUrl ?? '')
              }
              imageAlt={recipe.title}
              metadata={t('library.recipeMetadata', {
                minutes: recipe.prepTimeMinutes,
                count: recipe.servings,
              })}
              context={recipe.description}
              showSaveButton={false}
              onOpen={() => onSelect(recipe)}
              openLabel={t('mealPlanner.selectRecipe', {
                title: recipe.title,
              })}
              openTarget="page"
            />
          ))}
        </RecipeGrid>
      ) : (
        <Description>
          {query.trim()
            ? t('mealPlanner.noRecipeMatches')
            : hasSelectedCollection
              ? t('mealPlanner.noRecipesInCollection')
              : t('mealPlanner.noAvailableRecipes')}
        </Description>
      )}
    </PickerSection>
  )
}
