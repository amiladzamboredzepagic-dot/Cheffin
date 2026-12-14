import { styled } from '@mui/material'
import { Flex } from '../../components/ui/layout/Flex'

export const PlannerContent = styled('div')({
  maxWidth: 1400,
  margin: '0 auto',
})

export const PlannerToolbar = styled(Flex)(({ theme }) => ({
  margin: theme.spacing(4, 0, 3),
}))

export const ToolbarGroup = styled(Flex)(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: 12,
}))

export const PlannerButton = styled('button')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 44,
  minWidth: 44,
  padding: '0 14px',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: 9,
  backgroundColor: theme.palette.background.input,
  color: theme.palette.text.recipePrimary,
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
  '&:hover': { borderColor: theme.palette.primary.light },
  '&:focus-visible': { outline: `2px solid ${theme.palette.primary.light}` },
  '&:disabled': {
    cursor: 'wait',
    opacity: 0.65,
  },
}))

export const WeekHeading = styled(Flex)(({ theme }) => ({
  '& strong': {
    color: theme.palette.text.recipePrimary,
    fontFamily: theme.typography.fontFamilySerif,
    fontSize: 24,
    fontWeight: 400,
    lineHeight: 1.2,
  },
  '& span': { fontSize: 11 },
}))

export const CalendarScroll = styled('div')({
  overflowX: 'auto',
  paddingBottom: 8,
})

export const MonthGrid = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: 8,
  minWidth: 700,
})

export const MonthWeekday = styled('div')(({ theme }) => ({
  padding: '4px 8px',
  color: theme.palette.text.secondary,
  fontSize: 12,
  fontWeight: 600,
}))

export const MonthDay = styled('button', {
  shouldForwardProp: (prop) => prop !== 'outside' && prop !== 'today',
})<{ outside?: boolean; today?: boolean }>(({ theme, outside, today }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 6,
  minWidth: 0,
  minHeight: 110,
  padding: 10,
  border: `1px solid ${today ? theme.palette.success.main : theme.palette.divider}`,
  borderRadius: 9,
  backgroundColor: outside
    ? theme.palette.background.mealSlot
    : theme.palette.background.input,
  color: outside
    ? theme.palette.text.secondary
    : theme.palette.text.recipePrimary,
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  '&:hover': { borderColor: theme.palette.success.main },
  '&:focus-visible': { outline: `2px solid ${theme.palette.primary.light}` },
  '& strong': { fontSize: 14 },
}))

export const PlannerGrid = styled('div')({
  display: 'grid',
  gap: 12,
  minWidth: 0,
})

export const DayRow = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'minmax(130px, 0.85fr) minmax(0, 4fr)',
  gap: 12,
  minWidth: 0,
  '@media (max-width: 700px)': {
    gridTemplateColumns: '78px minmax(0, 1fr)',
    gap: 8,
  },
})

export const DayMeals = styled('div')({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  gap: 8,
  minWidth: 0,
  '@media (max-width: 700px)': {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  },
})

export const DayHeader = styled(Flex, {
  shouldForwardProp: (prop) => prop !== 'selected',
})<{ selected?: boolean }>(({ theme, selected }) => ({
  minWidth: 0,
  minHeight: 150,
  padding: '10px 12px',
  borderRadius: 9,
  color: selected ? '#fff' : theme.palette.text.recipePrimary,
  backgroundColor: selected ? '#356B4B' : theme.palette.background.secondary,
  fontSize: 12,
  '& small': {
    display: 'block',
    marginTop: 3,
    fontSize: 8,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
  '@media (max-width: 700px)': {
    padding: '8px 6px',
    '& small': { fontSize: 7 },
  },
}))

export const DayNumber = styled('span')(({ theme }) => ({
  fontFamily: theme.typography.fontFamilySerif,
  fontSize: 28,
  lineHeight: 1,
}))

export const MealCard = styled(Flex, {
  shouldForwardProp: (prop) => prop !== 'planned' && prop !== 'suggested',
})<{ planned?: boolean; suggested?: boolean }>(
  ({ theme, planned, suggested }) => ({
    minWidth: 0,
    minHeight: 150,
    padding: 11,
    border: suggested
      ? `1px dashed ${theme.palette.primary.light}`
      : `1px solid ${planned ? theme.palette.divider : theme.palette.background.mealSlot}`,
    borderRadius: 9,
    backgroundColor: suggested
      ? theme.palette.background.accent
      : planned
        ? theme.palette.background.input
        : theme.palette.background.mealSlot,
  }),
)

export const MealLabel = styled(Flex)(({ theme }) => ({
  minHeight: 14,
  color: theme.palette.text.secondary,
  fontSize: 9,
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}))

export const EmptyMeal = styled(Flex)(({ theme }) => ({
  flex: 1,
  color: theme.palette.text.secondary,
  fontSize: 10,
  textAlign: 'center',
}))

export const AddMealButton = styled('button')(({ theme }) => ({
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  width: '100%',
  padding: 8,
  border: 0,
  borderRadius: 6,
  background: 'transparent',
  color: theme.palette.text.secondary,
  font: 'inherit',
  fontSize: 10,
  textAlign: 'center',
  cursor: 'pointer',
  '&:hover': {
    color: theme.palette.success.main,
    backgroundColor: theme.palette.background.input,
  },
  '&:focus-visible': {
    outline: `2px solid ${theme.palette.primary.light}`,
  },
}))

export const PlannedMealImage = styled('img')(({ theme }) => ({
  width: '100%',
  height: 64,
  marginTop: 7,
  borderRadius: 5,
  objectFit: 'cover',
  backgroundColor: theme.palette.background.secondary,
}))

export const PlannedMealButton = styled('button')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  width: '100%',
  minWidth: 0,
  padding: 0,
  border: 0,
  borderRadius: 5,
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  '&:hover': {
    backgroundColor: theme.palette.background.mealSlot,
  },
  '&:focus-visible': {
    outline: `2px solid ${theme.palette.primary.light}`,
    outlineOffset: 2,
  },
}))

export const PlannedMealActions = styled('div')({
  position: 'relative',
  minWidth: 0,
  '&:hover .MuiButton-root, &:focus-within .MuiButton-root': {
    opacity: 1,
    pointerEvents: 'auto',
  },
  '@media (hover: none)': {
    '& .MuiButton-root': {
      opacity: 1,
      pointerEvents: 'auto',
    },
  },
})

export const PlannedMealName = styled('span')(({ theme }) => ({
  display: 'block',
  marginTop: 8,
  color: theme.palette.text.recipePrimary,
  fontSize: 12,
  fontWeight: 600,
  lineHeight: 1.3,
}))

export const PlannedMealMetadata = styled('span')(({ theme }) => ({
  display: 'block',
  marginTop: 6,
  color: theme.palette.text.secondary,
  fontSize: 10,
}))

export const MonthMealName = styled('span')(({ theme }) => ({
  width: '100%',
  overflow: 'hidden',
  color: theme.palette.text.secondary,
  fontSize: 10,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}))
