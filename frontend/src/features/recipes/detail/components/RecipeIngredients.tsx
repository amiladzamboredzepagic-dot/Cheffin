import { useState, type Dispatch, type SetStateAction } from 'react'
import { Box, Button, Divider, Typography } from '@mui/material'
import { ShoppingBasket } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { RecipeDetailsData } from '../recipeDetails.types'
import { IngredientList } from './IngredientList'
import { ServingsSelector } from './ServingsSelector'

interface RecipeIngredientsProps {
  recipe: RecipeDetailsData
  servings: number
  setServings: Dispatch<SetStateAction<number>>
  setNotice: (notice: string) => void
}

export function RecipeIngredients({
  recipe,
  servings,
  setServings,
  setNotice,
}: RecipeIngredientsProps) {
  const { t } = useTranslation()
  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([])
  const selectedIngredientCount = checkedIngredients.length
  const canScaleIngredients =
    recipe.servings !== null &&
    recipe.servings > 0 &&
    recipe.ingredients.length > 0 &&
    recipe.ingredients.every((item) => item.amount !== undefined)
  const toggleIngredient = (index: number) => {
    setCheckedIngredients((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    )
  }
  return (
    <Box
      sx={{
        p: { xs: 2, sm: 2.5 },
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        bgcolor: 'background.paper',
      }}
    >
      <Typography
        component="h2"
        sx={{
          mb: 2,
          fontFamily: (theme) => theme.typography.fontFamilySerif,
          fontSize: 26,
          color: 'text.label',
        }}
      >
        {t('recipeDetails.ingredientsTitle')}
      </Typography>
      {canScaleIngredients && (
        <ServingsSelector servings={servings} setServings={setServings} />
      )}
      <IngredientList
        ingredients={recipe.ingredients}
        servings={servings}
        originalServings={recipe.servings}
        checkedIngredients={checkedIngredients}
        onToggleIngredient={toggleIngredient}
      />
      {recipe.ingredients.length > 0 && (
        <>
          <Divider sx={{ my: 2 }} />
          <Button
            fullWidth
            variant="outlined"
            startIcon={<ShoppingBasket size={17} />}
            onClick={() =>
              setNotice(
                t('recipeDetails.shoppingListNotice', {
                  count: selectedIngredientCount || recipe.ingredients.length,
                }),
              )
            }
            sx={{
              mt: 1,
              py: 1.2,
              borderColor: 'divider',
              color: 'text.label',
            }}
          >
            {t('recipeDetails.addShoppingList')}
          </Button>
        </>
      )}
    </Box>
  )
}
