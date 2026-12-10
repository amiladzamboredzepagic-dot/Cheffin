import { styled } from '@mui/material'
import { Flex } from '../../../components/ui/layout/Flex'

export const PickerContent = styled(Flex)({
  width: '100%',
  minHeight: 0,
  flex: '1 1 auto',
})

export const PickerSection = styled('section')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
}))

export const RecipeFiltersRow = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  width: '100%',
  '& > div:first-of-type': {
    flex: '1 1 280px',
    width: 'auto',
    minWidth: 0,
  },
  [theme.breakpoints.down('md')]: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
}))

export const MealTypeFilterGroup = styled(Flex)({
  flex: '0 1 auto',
  flexWrap: 'wrap',
})

export const PickerCollectionGrid = styled('div')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  gap: theme.spacing(1.5),
  [theme.breakpoints.down('md')]: {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  },
  [theme.breakpoints.down('sm')]: {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
}))
