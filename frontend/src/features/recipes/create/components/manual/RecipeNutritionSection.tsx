import { Chip } from '@mui/material'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { FormTextField } from '../../../../../components/ui/forms/FormTextField'
import type { RecipeNutritionInput } from '../../../recipes.graphql'
import type { RecipeNutritionLookupStatus } from '../../hooks/useRecipeNutritionEstimate'
import {
  ManualDetailsGrid,
  ManualRecipePanel,
  ManualSectionHint,
  ManualSectionTitle,
} from '../WriteYourOwnRecipe.styles'

interface RecipeNutritionSectionProps {
  values: RecipeNutritionInput
  status: RecipeNutritionLookupStatus
  errorMessage?: string
  incompleteMessage?: string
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
  status,
  errorMessage,
  incompleteMessage,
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
        {errorMessage ??
          t(
            status === 'error'
              ? 'recipeCreate.nutritionLookupError'
              : status === 'incomplete'
                ? (incompleteMessage ??
                  t('recipeCreate.nutritionLookupInstructions'))
                : status === 'loading'
                  ? 'recipeCreate.nutritionLookupLoading'
                  : 'recipeCreate.nutritionHint',
          )}
      </ManualSectionHint>
      {values.source === 'usda_food_data_central' && (
        <Chip
          component="a"
          href="https://fdc.nal.usda.gov/"
          target="_blank"
          rel="noreferrer"
          label={t('recipeCreate.nutritionSource')}
          size="small"
          color="success"
          variant="filled"
          sx={{ alignSelf: 'flex-start' }}
        />
      )}
      <ManualDetailsGrid>
        {nutritionFields.map(({ field, label, step }) => (
          <FormTextField
            key={field}
            label={t(`recipeCreate.${label}`)}
            type="number"
            value={values[field] ?? ''}
            slotProps={{
              htmlInput: {
                min: 0,
                step,
                readOnly:
                  status === 'loading' ||
                  values.source === 'usda_food_data_central',
                'aria-describedby': hintId,
              },
            }}
            onChange={(event) => {
              if (values.source === 'usda_food_data_central') return
              const rawValue = event.target.value
              const value = rawValue === '' ? null : Number(rawValue)
              if (value === null || Number.isFinite(value)) {
                onChange({ ...values, [field]: value })
              }
            }}
          />
        ))}
      </ManualDetailsGrid>
    </ManualRecipePanel>
  )
}
