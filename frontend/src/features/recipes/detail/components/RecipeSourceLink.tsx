import { Box, Typography } from '@mui/material'
import { ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function RecipeSourceLink({ sourceUrl }: { sourceUrl: string }) {
  const { t } = useTranslation()

  return (
    <Typography sx={{ mt: 3, color: 'text.secondary', fontSize: 14 }}>
      {t('recipeDetails.videoReference')}{' '}
      <Box
        component="a"
        href={sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        sx={{
          color: 'primary.main',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
        }}
      >
        {t('recipeDetails.watchOnYoutube')}
        <ExternalLink size={14} aria-hidden="true" />
      </Box>
    </Typography>
  )
}
