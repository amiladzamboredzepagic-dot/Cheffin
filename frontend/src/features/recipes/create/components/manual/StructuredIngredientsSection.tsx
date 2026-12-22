import { Box, styled } from '@mui/material'
import { memo, type Dispatch, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { Minus } from 'lucide-react'
import { Flex } from '../../../../../components/ui/layout/Flex'
import type { RecipeIngredientDraft } from '../../../recipeIngredients'
import { AddListItemButton } from './AddListItemButton'
import {
  ManualFieldLabel,
  ManualIconButton,
  ManualListRow,
  ManualRecipePanel,
  ManualSectionHeading,
  ManualSectionHint,
  ManualSectionNumber,
  ManualSectionTitle,
  ManualTextInput,
} from '../WriteYourOwnRecipe.styles'

interface StructuredIngredientsSectionProps {
  ingredients: RecipeIngredientDraft[]
  setIngredients: Dispatch<SetStateAction<RecipeIngredientDraft[]>>
}

const IngredientFields = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns:
    'minmax(58px, 0.6fr) minmax(75px, 0.7fr) minmax(105px, 1.6fr)',
  gap: theme.spacing(0.75),
  minWidth: 0,
  [theme.breakpoints.down('sm')]: {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    '& > :last-of-type': {
      gridColumn: '1 / -1',
    },
  },
}))

function StructuredIngredientsSectionView({
  ingredients,
  setIngredients,
}: StructuredIngredientsSectionProps) {
  const { t } = useTranslation()

  const updateIngredient = (
    index: number,
    field: keyof RecipeIngredientDraft,
    value: string,
  ) => {
    setIngredients((current) =>
      current.map((ingredient, ingredientIndex) =>
        ingredientIndex === index
          ? { ...ingredient, [field]: value }
          : ingredient,
      ),
    )
  }

  const removeIngredient = (index: number) => {
    setIngredients((current) =>
      current.length > 1
        ? current.filter((_, ingredientIndex) => ingredientIndex !== index)
        : current,
    )
  }

  return (
    <ManualRecipePanel direction="column" align="stretch" gap={1.75}>
      <ManualSectionHeading direction="row" align="baseline" gap={1.75}>
        <ManualSectionNumber>02</ManualSectionNumber>

        <ManualSectionTitle>
          {t('recipeCreate.ingredientsTitle')}
        </ManualSectionTitle>
      </ManualSectionHeading>

      <ManualSectionHint>{t('recipeCreate.ingredientsHint')}</ManualSectionHint>

      <ManualFieldLabel>
        {t('recipeCreate.ingredientsLabel')} *
      </ManualFieldLabel>

      <Flex direction="column" align="stretch" gap={0.75}>
        {ingredients.map((ingredient, index) => {
          const number = index + 1
          const ingredientLabel = t('recipeCreate.ingredientNumber', {
            number,
          })
          return (
            <ManualListRow key={index}>
              <IngredientFields>
                <ManualTextInput
                  aria-label={`${ingredientLabel}: ${t('recipeCreate.ingredientAmountLabel')}`}
                  type="number"
                  min="0"
                  step="any"
                  placeholder={t('recipeCreate.ingredientAmountPlaceholder')}
                  value={ingredient.amount}
                  onChange={(event) =>
                    updateIngredient(index, 'amount', event.target.value)
                  }
                />
                <ManualTextInput
                  aria-label={`${ingredientLabel}: ${t('recipeCreate.ingredientUnitLabel')}`}
                  maxLength={40}
                  placeholder={t('recipeCreate.ingredientUnitPlaceholder')}
                  value={ingredient.unit}
                  onChange={(event) =>
                    updateIngredient(index, 'unit', event.target.value)
                  }
                />
                <ManualTextInput
                  aria-label={`${ingredientLabel}: ${t('recipeCreate.ingredientNameLabel')}`}
                  maxLength={200}
                  placeholder={t('recipeCreate.ingredientNamePlaceholder')}
                  value={ingredient.name}
                  onChange={(event) =>
                    updateIngredient(index, 'name', event.target.value)
                  }
                  required={
                    ingredients.every((item) => !item.name.trim()) &&
                    index === 0
                  }
                />
              </IngredientFields>
              <ManualIconButton
                type="button"
                aria-label={t('recipeCreate.removeIngredient', {
                  number,
                })}
                onClick={() => removeIngredient(index)}
              >
                <Minus size={15} aria-hidden="true" />
              </ManualIconButton>
            </ManualListRow>
          )
        })}
      </Flex>

      <AddListItemButton
        label={t('recipeCreate.addIngredient')}
        onClick={() =>
          setIngredients((current) => [
            ...current,
            { name: '', amount: '', unit: '' },
          ])
        }
      />
    </ManualRecipePanel>
  )
}

export const StructuredIngredientsSection = memo(
  StructuredIngredientsSectionView,
)
