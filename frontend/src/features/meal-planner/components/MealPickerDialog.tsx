import { Alert } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GenericModal } from '../../../components/ui/modals/GenericModal'
import { useMyCollectionsQuery } from '../../recipes/create/hooks/useMyCollectionsQuery'
import { useMyRecipesQuery } from '../../library/hooks/useMyRecipesQuery'
import { useMySavedRecipesQuery } from '../../recipes/hooks/useMySavedRecipesQuery'
import {
  filterMealPlannerRecipes,
  type Meal,
  type MealPlannerRecipe,
} from '../mealPlanner.data'
import { MealPickerCollectionsSection } from './MealPickerCollectionsSection'
import { MealPickerRecipeResults } from './MealPickerRecipeResults'
import { PickerContent } from './MealPickerDialog.styles'

interface MealPickerDialogProps {
  open: boolean
  date: Date | null
  meal: Meal | null
  selectionError: boolean
  onClose: () => void
  onSelect: (recipe: MealPlannerRecipe) => void
}

export function MealPickerDialog({
  open,
  date,
  meal,
  selectionError,
  onClose,
  onSelect,
}: MealPickerDialogProps) {
  const { t, i18n } = useTranslation()
  const [query, setQuery] = useState('')
  const [selectedCollectionId, setSelectedCollectionId] = useState<
    string | null
  >(null)
  const [selectedMealType, setSelectedMealType] = useState<Meal | null>(meal)
  const {
    collections,
    loading: collectionsLoading,
    error: collectionsError,
  } = useMyCollectionsQuery(!open)
  const {
    recipes: savedRecipes,
    loading: savedRecipesLoading,
    error: savedRecipesError,
  } = useMySavedRecipesQuery(!open)
  const {
    recipes: myRecipes,
    loading: myRecipesLoading,
    error: myRecipesError,
  } = useMyRecipesQuery(!open)

  const allRecipes: MealPlannerRecipe[] = [
    ...(myRecipes ?? []),
    ...savedRecipes,
  ]
  const filteredRecipes = filterMealPlannerRecipes(
    allRecipes,
    selectedCollectionId,
    query,
    i18n.resolvedLanguage,
    selectedMealType,
  )
  const dateLabel =
    date &&
    new Intl.DateTimeFormat(i18n.resolvedLanguage, {
      dateStyle: 'full',
    }).format(date)

  return (
    <GenericModal
      open={open}
      onClose={onClose}
      title={t('mealPlanner.chooseRecipe')}
      description={
        dateLabel && meal
          ? t('mealPlanner.addRecipeFor', {
              meal: t(`weeklyPlan.meals.${meal}`),
              date: dateLabel,
            })
          : undefined
      }
      closeLabel={t('common.close')}
      panelSx={{ maxWidth: 1120, height: 'min(88dvh, 920px)' }}
      content={
        <PickerContent
          direction="column"
          align="stretch"
          gap={{ xs: 2.5, sm: 3 }}
        >
          {selectionError && (
            <Alert severity="error">{t('mealPlanner.addMealError')}</Alert>
          )}
          <MealPickerCollectionsSection
            collections={collections}
            recipes={allRecipes}
            loading={
              collectionsLoading || myRecipesLoading || savedRecipesLoading
            }
            error={Boolean(collectionsError)}
            selectedCollectionId={selectedCollectionId}
            onSelectCollection={(collectionId) =>
              setSelectedCollectionId((selected) =>
                selected === collectionId ? null : collectionId,
              )
            }
          />
          <MealPickerRecipeResults
            recipes={filteredRecipes}
            loading={myRecipesLoading || savedRecipesLoading}
            savedRecipesError={Boolean(savedRecipesError)}
            myRecipesError={Boolean(myRecipesError)}
            query={query}
            selectedMealType={selectedMealType}
            hasSelectedCollection={Boolean(selectedCollectionId)}
            onQueryChange={setQuery}
            onMealTypeChange={setSelectedMealType}
            onSelect={onSelect}
          />
        </PickerContent>
      }
    />
  )
}
