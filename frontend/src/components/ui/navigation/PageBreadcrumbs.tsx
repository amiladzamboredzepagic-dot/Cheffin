import {
  Breadcrumbs,
  Typography,
  type SxProps,
  type Theme,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export interface BreadcrumbItem {
  label: string
  to?: string
}

interface PageBreadcrumbsProps {
  items: BreadcrumbItem[]
  ariaLabel?: string
  sx?: SxProps<Theme>
}

export function PageBreadcrumbs({
  items,
  ariaLabel,
  sx,
}: PageBreadcrumbsProps) {
  const { t } = useTranslation()

  return (
    <Breadcrumbs
      aria-label={ariaLabel ?? t('common.breadcrumbs')}
      separator="/"
      sx={sx}
    >
      {items.map((item, index) => {
        const isCurrent = index === items.length - 1
        return item.to && !isCurrent ? (
          <Typography
            key={index}
            component={Link}
            to={item.to}
            color="text.secondary"
            sx={{ textDecoration: 'none', fontSize: 13 }}
          >
            {item.label}
          </Typography>
        ) : (
          <Typography
            key={index}
            aria-current={isCurrent ? 'page' : undefined}
            sx={{
              color: isCurrent ? 'text.primary' : 'text.secondary',
              fontSize: 13,
            }}
          >
            {item.label}
          </Typography>
        )
      })}
    </Breadcrumbs>
  )
}
