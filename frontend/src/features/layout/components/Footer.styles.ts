import { styled, Typography } from '@mui/material'
import { Flex } from '../../../components/ui/layout/Flex'

export const FooterContainer = styled(Flex)(({ theme }) => ({
  width: '100%',
  height: '70px',
  boxSizing: 'border-box',
  marginTop: 'auto',
  flexShrink: 0,
  paddingInline: theme.spacing(2),
  backgroundColor: theme.palette.background.default,
  borderTop: `1px solid ${theme.palette.divider}`,
  [theme.breakpoints.up('md')]: {
    paddingInline: theme.spacing(8),
  },
  [theme.breakpoints.down('sm')]: {
    height: 'auto',
    paddingBlock: theme.spacing(2),
  },
}))

export const BrandMotto = styled(Typography)(({ theme }) => ({
  fontFamily: "'Lora', serif",
  fontStyle: 'italic',
  fontWeight: 400,
  fontSize: '14px',
  lineHeight: '18px',
  color: theme.palette.primary.light,
  width: '193px',
  height: '18px',
  whiteSpace: 'nowrap',
  [theme.breakpoints.down('sm')]: {
    width: 'auto',
    height: 'auto',
    whiteSpace: 'normal',
    textAlign: 'center',
  },
}))
