import type { ComponentProps } from 'react'
import {
  ManualRecipeColumn,
  ManualRecipeGrid,
} from './WriteYourOwnRecipe.styles'
import { MethodSection } from './manual/MethodSection'
import { PhotoSection } from './manual/PhotoSection'
import { RecipeCollectionSection } from './manual/RecipeCollectionSection'
import { RecipeBasicsSection } from './manual/RecipeBasicsSection'
import { RecipeDetailsSection } from './manual/RecipeDetailsSection'
import { RecipePreferencesSection } from './manual/RecipePreferencesSection'
import { RecipeNutritionSection } from './manual/RecipeNutritionSection'
import { StructuredIngredientsSection } from './manual/StructuredIngredientsSection'

interface WriteYourOwnRecipeFieldsProps {
  photoResetKey: number
  basics: ComponentProps<typeof RecipeBasicsSection>
  ingredients: ComponentProps<typeof StructuredIngredientsSection>
  method: ComponentProps<typeof MethodSection>
  photo: ComponentProps<typeof PhotoSection>
  details: ComponentProps<typeof RecipeDetailsSection>
  nutrition: ComponentProps<typeof RecipeNutritionSection>
  preferences: ComponentProps<typeof RecipePreferencesSection>
  collection: ComponentProps<typeof RecipeCollectionSection>
}

export function WriteYourOwnRecipeFields({
  photoResetKey,
  basics,
  ingredients,
  method,
  photo,
  details,
  nutrition,
  preferences,
  collection,
}: WriteYourOwnRecipeFieldsProps) {
  return (
    <ManualRecipeGrid>
      <ManualRecipeColumn direction="column" align="stretch" gap={2.5}>
        <RecipeBasicsSection {...basics} />
        <StructuredIngredientsSection {...ingredients} />
        <MethodSection {...method} />
      </ManualRecipeColumn>

      <ManualRecipeColumn direction="column" align="stretch" gap={2.5}>
        <PhotoSection key={photoResetKey} {...photo} />
        <RecipeDetailsSection {...details} />
        <RecipeNutritionSection {...nutrition} />
        <RecipePreferencesSection {...preferences} />
        <RecipeCollectionSection {...collection} />
      </ManualRecipeColumn>
    </ManualRecipeGrid>
  )
}
