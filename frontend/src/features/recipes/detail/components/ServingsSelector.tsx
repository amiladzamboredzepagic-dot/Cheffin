import type { Dispatch, SetStateAction } from 'react'
import { IconButton, Stack, Typography } from '@mui/material'
import { Minus, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface ServingsSelectorProps {
  servings: number
  setServings: Dispatch<SetStateAction<number>>
}

export function ServingsSelector({
  servings,
  setServings,
}: ServingsSelectorProps) {
  const { t } = useTranslation()

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 1,
        gap: 1,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 5,
        bgcolor: 'background.paper',
      }}
    >
      <IconButton
        aria-label={t('recipeDetails.decreaseServings')}
        disabled={servings <= 1}
        onClick={() => setServings((value) => Math.max(1, value - 1))}
        size="small"
      >
        <Minus size={16} />
      </IconButton>
      <Typography
        sx={{ color: 'text.secondary', fontSize: 'caption.fontSize' }}
      >
        {servings === 1
          ? t('recipeDetails.servingOne')
          : t('recipeDetails.servingCount', { count: servings })}
      </Typography>
      <IconButton
        aria-label={t('recipeDetails.increaseServings')}
        disabled={servings >= 12}
        onClick={() => setServings((value) => Math.min(12, value + 1))}
        size="small"
      >
        <Plus size={16} />
      </IconButton>
    </Stack>
  )
}
