import { Box } from '@mui/material'

export interface ChipProps {
  label: string
  size?: 'small' | 'medium'
  selected?: boolean
  onClick?: () => void
  backgroundColor?: string
  textColor?: string
  borderColor?: string
  title?: string
  ariaLabel?: string
  tabIndex?: number
}

export function Chip({
  label,
  size = 'medium',
  selected = false,
  onClick,
  backgroundColor,
  textColor,
  borderColor,
  title,
  ariaLabel,
  tabIndex,
}: ChipProps) {
  return (
    <Box
      component={onClick ? 'button' : 'span'}
      type={onClick ? 'button' : undefined}
      aria-pressed={onClick ? selected : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      title={title}
      tabIndex={tabIndex}
      sx={(theme) => ({
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        padding: size === 'small' ? '4px 10px' : '10px 24px',
        border: '1px solid',
        borderColor:
          borderColor ??
          (selected ? theme.palette.primary.light : theme.palette.divider),
        borderRadius: '24px',
        backgroundColor:
          backgroundColor ??
          (selected
            ? theme.palette.primary.light
            : theme.palette.background.input),
        color:
          textColor ??
          (selected
            ? theme.palette.primary.contrastText
            : theme.palette.primary.light),
        fontFamily: theme.typography.fontFamily,
        fontStyle: 'normal',
        fontSize: theme.typography.caption.fontSize,
        fontWeight: theme.typography.fontWeightRegular,
        lineHeight: 'normal',
        cursor: onClick ? 'pointer' : undefined,
      })}
    >
      {label}
    </Box>
  )
}
