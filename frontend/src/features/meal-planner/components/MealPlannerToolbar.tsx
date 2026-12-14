import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { SxProps, Theme } from '@mui/material/styles'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { CustomSelectMenu } from '../../../components/ui/menus/CustomSelectMenu'
import type { PlannerView } from '../mealPlanner.data'
import {
  PlannerToolbar,
  ToolbarGroup,
  WeekHeading,
} from '../MealPlannerPage.styles'

const plannerButtonSx: SxProps<Theme> = (theme) => ({
  minWidth: 44,
  height: 44,
  px: '14px',
  borderColor: theme.palette.primary.main,
  borderRadius: '9px',
  font: 'inherit',
  fontWeight: 600,
  '&:hover:not(:disabled)': {
    borderColor: theme.palette.primary.light,
    backgroundColor: theme.palette.background.accent,
  },
  '&:focus-visible': { outline: `2px solid ${theme.palette.primary.light}` },
})

interface MealPlannerToolbarProps {
  view: PlannerView
  selectedDate: Date
  week: Date[]
  onMovePeriod: (direction: number) => void
  onToday: () => void
  onViewChange: (view: PlannerView) => void
}

export function MealPlannerToolbar({
  view,
  selectedDate,
  week,
  onMovePeriod,
  onToday,
  onViewChange,
}: MealPlannerToolbarProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage
  const weekRange = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatRange(week[0], week[6])
  const monthTitle = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
  }).format(selectedDate)

  return (
    <PlannerToolbar justify="space-between" wrap="wrap" gap={2}>
      <ToolbarGroup wrap="wrap" gap={2}>
        <ActionButton
          type="button"
          kind="secondary"
          onClick={() => onMovePeriod(-1)}
          aria-label={t(
            view === 'week'
              ? 'mealPlanner.previousWeek'
              : 'mealPlanner.previousMonth',
          )}
          text={<ChevronLeft size={17} aria-hidden="true" />}
          sx={plannerButtonSx}
        />
        <WeekHeading
          direction="column"
          align="stretch"
          gap={0.375}
          aria-live="polite"
        >
          <strong>{view === 'week' ? weekRange : monthTitle}</strong>
          <span>
            {t(
              view === 'week'
                ? 'mealPlanner.weekView'
                : 'mealPlanner.monthView',
            )}
          </span>
        </WeekHeading>
        <ActionButton
          type="button"
          kind="secondary"
          onClick={() => onMovePeriod(1)}
          aria-label={t(
            view === 'week' ? 'mealPlanner.nextWeek' : 'mealPlanner.nextMonth',
          )}
          text={<ChevronRight size={17} aria-hidden="true" />}
          sx={plannerButtonSx}
        />
        <ActionButton
          type="button"
          kind="secondary"
          onClick={onToday}
          text={t('mealPlanner.today')}
          sx={plannerButtonSx}
        />
      </ToolbarGroup>
      <ToolbarGroup wrap="wrap" gap={2}>
        <CustomSelectMenu
          label={t('mealPlanner.calendarView')}
          hideLabel
          compact
          searchable={false}
          value={view}
          options={[
            { id: 'week', label: t('mealPlanner.weekView') },
            { id: 'month', label: t('mealPlanner.monthView') },
          ]}
          onChange={(value) => {
            if (value === 'week' || value === 'month') onViewChange(value)
          }}
        />
      </ToolbarGroup>
    </PlannerToolbar>
  )
}
