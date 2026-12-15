import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { FormTextField } from '../../../../../components/ui/forms/FormTextField'
import type { RecipeNutritionInput } from '../../../recipes.graphql'
import {
  ManualDetailsGrid,
  ManualRecipePanel,
  ManualSectionHint,
  ManualSectionTitle,
} from '../WriteYourOwnRecipe.styles'

interface RecipeNutritionSectionProps {
  values: RecipeNutritionInput
  onChange: (values: RecipeNutritionInput) => void
}

const nutritionFields = [
  { field: 'caloriesKcal', label: 'nutritionCalories', step: 1 },
  { field: 'proteinG', label: 'nutritionProtein', step: 0.1 },
  { field: 'carbohydratesG', label: 'nutritionCarbohydrates', step: 0.1 },
  { field: 'fiberG', label: 'nutritionFiber', step: 0.1 },
  { field: 'fatG', label: 'nutritionFat', step: 0.1 },
  { field: 'sodiumMg', label: 'nutritionSodium', step: 1 },
] as const

export function RecipeNutritionSection({
  values,
  onChange,
}: RecipeNutritionSectionProps) {
  const { t } = useTranslation()
  const hintId = useId()

  return (
    <ManualRecipePanel direction="column" align="stretch" gap={1.75}>
      <ManualSectionTitle>
        {t('recipeCreate.nutritionPerServing')}
      </ManualSectionTitle>
      <ManualSectionHint id={hintId}>
        {t('recipeCreate.nutritionHint')}
      </ManualSectionHint>
      <ManualDetailsGrid>
        {nutritionFields.map(({ field, label, step }) => (
          <FormTextField
            key={field}
            label={t(`recipeCreate.${label}`)}
            type="number"
            value={values[field] ?? ''}
            onChange={(event) => {
              const rawValue = event.target.value
              const value = rawValue === '' ? null : Number(rawValue)
              if (value === null || Number.isFinite(value)) {
                onChange({ ...values, [field]: value })
              }
            }}
            slotProps={{
              htmlInput: {
                min: 0,
                step,
                'aria-describedby': hintId,
              },
            }}
          />
        ))}
      </ManualDetailsGrid>
    </ManualRecipePanel>
  )
}
