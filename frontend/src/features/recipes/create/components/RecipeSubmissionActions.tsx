import { BookmarkPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../../components/ui/actions/ActionButton'
import { FeedbackSnackbar } from '../../../../components/ui/feedback/FeedbackSnackbar'
import { Flex } from '../../../../components/ui/layout/Flex'
import {
  RECIPE_ACTION,
  RECIPE_FEEDBACK,
  type RecipeAction,
  type RecipeFeedback,
} from './recipeSubmission.types'

interface RecipeSubmissionActionsProps {
  isEditing: boolean
  canSubmitRecipe: boolean
  croppingPhoto: boolean
  creating: boolean
  updating: boolean
  submitting: RecipeAction | null
  feedback: RecipeFeedback | null
  onFeedbackClose: () => void
}

export function RecipeSubmissionActions({
  isEditing,
  canSubmitRecipe,
  croppingPhoto,
  creating,
  updating,
  submitting,
  feedback,
  onFeedbackClose,
}: RecipeSubmissionActionsProps) {
  const { t } = useTranslation()

  return (
    <>
      <Flex align="stretch" wrap="wrap" gap={2}>
        <ActionButton
          type="submit"
          value={RECIPE_ACTION.SAVE}
          disabled={
            !canSubmitRecipe ||
            croppingPhoto ||
            creating ||
            updating ||
            submitting !== null
          }
          text={
            <>
              <BookmarkPlus size={18} aria-hidden="true" />
              {t(
                isEditing
                  ? submitting === RECIPE_ACTION.SAVE
                    ? 'recipeCreate.updating'
                    : 'recipeCreate.updateAction'
                  : submitting === RECIPE_ACTION.SAVE
                    ? 'recipeCreate.saving'
                    : 'recipeCreate.saveAction',
              )}
            </>
          }
          sx={{ gap: 1 }}
        />
        {!isEditing && (
          <ActionButton
            type="submit"
            value={RECIPE_ACTION.PUBLISH}
            disabled={
              !canSubmitRecipe ||
              croppingPhoto ||
              creating ||
              submitting !== null
            }
            text={t(
              submitting === RECIPE_ACTION.PUBLISH
                ? 'recipeCreate.publishing'
                : 'recipeCreate.publishAction',
            )}
          />
        )}
      </Flex>

      {feedback && (
        <FeedbackSnackbar
          open
          severity={feedback === RECIPE_FEEDBACK.ERROR ? 'error' : 'success'}
          message={t(
            feedback === RECIPE_FEEDBACK.PUBLISHED
              ? 'recipeCreate.publishSuccess'
              : feedback === RECIPE_FEEDBACK.SAVED
                ? 'recipeCreate.saveSuccess'
                : 'recipeCreate.saveFailed',
          )}
          onClose={onFeedbackClose}
        />
      )}
    </>
  )
}
