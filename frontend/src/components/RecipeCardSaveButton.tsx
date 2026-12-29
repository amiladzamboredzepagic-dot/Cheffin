import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bookmark } from 'lucide-react'
import { SaveButton } from './RecipeCard.styles'

interface RecipeCardSaveButtonProps {
  title: string
  saved: boolean
  onSavedChange?: (saved: boolean) => void
  disabled: boolean
}

export function RecipeCardSaveButton({
  title,
  saved,
  onSavedChange,
  disabled,
}: RecipeCardSaveButtonProps) {
  const { t } = useTranslation()
  const [localSaved, setLocalSaved] = useState(saved)
  const isSaved = onSavedChange ? saved : localSaved

  return (
    <SaveButton
      aria-label={t(isSaved ? 'recipeCard.removeSaved' : 'recipeCard.save', {
        title,
      })}
      aria-pressed={isSaved}
      disabled={disabled}
      onClick={() => {
        if (onSavedChange) onSavedChange(!isSaved)
        else setLocalSaved((current) => !current)
      }}
      size="small"
    >
      <Bookmark
        size={18}
        strokeWidth={1.7}
        fill={isSaved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
    </SaveButton>
  )
}
