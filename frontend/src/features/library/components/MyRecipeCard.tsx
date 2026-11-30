import { Box } from '@mui/material'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { RecipeCard } from '../../../components/RecipeCard'
import { RecipeSourceChip } from '../../../components/ui/chips/RecipeSourceChip'
import { Flex } from '../../../components/ui/layout/Flex'
import { Description } from '../../../components/ui/typography/Description'
import { getRecipeAttributeTags } from '../../discovery/recipeTags'
import type { MyRecipe } from '../hooks/useMyRecipesQuery'
import { MyRecipeActionsMenu } from './MyRecipeActionsMenu'
import { getRecipeDetailsPath } from '../../recipes/detail/RecipeDetailsRoutes'

interface MyRecipeCardProps {
  recipe: MyRecipe
  isInCollection: boolean
  actionsDisabled: boolean
  onPublish: (recipeId: string) => void
  onEdit: (recipeId: string) => void
  onDelete: (recipe: MyRecipe) => void
}

export function MyRecipeCard({
  recipe,
  isInCollection,
  actionsDisabled,
  onPublish,
  onEdit,
  onDelete,
}: MyRecipeCardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <Box>
      <RecipeCard
        title={recipe.title}
        imageUrl={
          recipe.photoBase64 && recipe.photoContentType
            ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
            : (recipe.imageUrl ?? '')
        }
        imageAlt={recipe.title}
        tag={
          getRecipeAttributeTags(recipe, (key) => t(key)).join(' · ') ||
          undefined
        }
        metadata={t('library.recipeMetadata', {
          minutes: recipe.prepTimeMinutes,
          count: recipe.servings,
        })}
        context={recipe.description}
        showSaveButton={false}
        onOpen={() =>
          navigate(getRecipeDetailsPath(recipe.id), {
            state: { returnTo: pathname },
          })
        }
        openLabel={t('discovery.viewRecipeTitle', { title: recipe.title })}
        openTarget="page"
      />
      <Flex align="center" justify="space-between" gap={1} sx={{ mt: 1 }}>
        <Flex align="center" gap={1}>
          <Description>
            {t(recipe.isPrivate ? 'library.draft' : 'library.published')}
          </Description>
          {isInCollection && (
            <RecipeSourceChip label={t('library.yourRecipe')} />
          )}
        </Flex>
        <MyRecipeActionsMenu
          recipe={recipe}
          disabled={actionsDisabled}
          onPublish={onPublish}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </Flex>
    </Box>
  )
}
