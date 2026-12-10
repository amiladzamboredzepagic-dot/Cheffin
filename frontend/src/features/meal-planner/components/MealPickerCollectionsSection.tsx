import { Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Loading } from '../../../components/ui/feedback/Loading'
import { LibraryCollectionCard } from '../../library/components/LibraryCollectionCard'
import type { RecipeCollection } from '../../recipes/create/hooks/useMyCollectionsQuery'
import type { MealPlannerRecipe } from '../mealPlanner.data'
import { SectionTitle } from '../../library/LibraryPage.styles'
import { PickerCollectionGrid, PickerSection } from './MealPickerDialog.styles'

interface MealPickerCollectionsSectionProps {
  collections: RecipeCollection[]
  recipes: MealPlannerRecipe[]
  loading: boolean
  error: boolean
  selectedCollectionId: string | null
  onSelectCollection: (collectionId: string) => void
}

const FALLBACK_COLLECTION_IMAGE =
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=700&q=80'

export function MealPickerCollectionsSection({
  collections,
  recipes,
  loading,
  error,
  selectedCollectionId,
  onSelectCollection,
}: MealPickerCollectionsSectionProps) {
  const { t } = useTranslation()

  const getCollectionImage = (collectionId: string) => {
    const recipe = recipes.find(
      (item) =>
        item.collectionId === collectionId &&
        ((item.photoBase64 && item.photoContentType) || item.imageUrl),
    )
    return {
      imageUrl:
        recipe?.photoBase64 && recipe.photoContentType
          ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
          : (recipe?.imageUrl ?? FALLBACK_COLLECTION_IMAGE),
      imageAlt: recipe?.title ?? '',
    }
  }

  return (
    <PickerSection aria-labelledby="meal-picker-collections">
      <SectionTitle id="meal-picker-collections">
        {t('library.collections')}
      </SectionTitle>
      {loading ? (
        <Loading label={t('library.loadingCollections')} />
      ) : error ? (
        <Alert severity="error">{t('library.collectionsError')}</Alert>
      ) : (
        <PickerCollectionGrid>
          {collections.map((collection) => {
            const image = getCollectionImage(collection.id)
            const recipeCount = recipes.filter(
              (recipe) => recipe.collectionId === collection.id,
            ).length
            return (
              <LibraryCollectionCard
                key={collection.id}
                name={collection.name}
                recipeCount={recipeCount}
                imageUrl={image.imageUrl}
                imageAlt={image.imageAlt}
                selected={selectedCollectionId === collection.id}
                onClick={() => onSelectCollection(collection.id)}
              />
            )
          })}
        </PickerCollectionGrid>
      )}
    </PickerSection>
  )
}
