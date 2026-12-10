import { useTranslation } from 'react-i18next'
import { SearchField } from '../../../components/ui/forms/SearchField'
import { Chip } from '../../../components/ui/chips/Chip'
import { meals, type Meal } from '../mealPlanner.data'
import {
  MealTypeFilterGroup,
  RecipeFiltersRow,
} from './MealPickerDialog.styles'

interface MealPickerRecipeFiltersProps {
  query: string
  selectedMealType: Meal | null
  onQueryChange: (query: string) => void
  onMealTypeChange: (mealType: Meal | null) => void
}

export function MealPickerRecipeFilters({
  query,
  selectedMealType,
  onQueryChange,
  onMealTypeChange,
}: MealPickerRecipeFiltersProps) {
  const { t } = useTranslation()

  return (
    <RecipeFiltersRow>
      <SearchField
        value={query}
        onChange={onQueryChange}
        placeholder={t('mealPlanner.searchRecipes')}
      />
      <MealTypeFilterGroup
        role="group"
        aria-label={t('mealPlanner.filterByMealType')}
        gap={0.75}
      >
        <Chip
          label={t('mealPlanner.allMealTypes')}
          selected={selectedMealType === null}
          onClick={() => onMealTypeChange(null)}
        />
        {meals.map((mealType) => (
          <Chip
            key={mealType}
            label={t(`weeklyPlan.meals.${mealType}`)}
            selected={selectedMealType === mealType}
            onClick={() => onMealTypeChange(mealType)}
          />
        ))}
      </MealTypeFilterGroup>
    </RecipeFiltersRow>
  )
}
