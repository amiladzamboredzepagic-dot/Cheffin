import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CustomSelectMenu } from '../../../components/ui/menus/CustomSelectMenu'
import type { PlannerView } from '../mealPlanner.data'
import {
  PlannerButton,
  PlannerToolbar,
  ToolbarGroup,
  WeekHeading,
} from '../MealPlannerPage.styles'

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
        <PlannerButton
          onClick={() => onMovePeriod(-1)}
          aria-label={t(
            view === 'week'
              ? 'mealPlanner.previousWeek'
              : 'mealPlanner.previousMonth',
          )}
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </PlannerButton>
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
        <PlannerButton
          onClick={() => onMovePeriod(1)}
          aria-label={t(
            view === 'week' ? 'mealPlanner.nextWeek' : 'mealPlanner.nextMonth',
          )}
        >
          <ChevronRight size={17} aria-hidden="true" />
        </PlannerButton>
        <PlannerButton onClick={onToday}>
          {t('mealPlanner.today')}
        </PlannerButton>
      </ToolbarGroup>
      <ToolbarGroup wrap="wrap" gap={2}>
        <span>{t('mealPlanner.planningComingSoon')}</span>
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
