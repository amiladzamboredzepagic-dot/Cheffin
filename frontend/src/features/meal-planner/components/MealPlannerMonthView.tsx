import { useTranslation } from 'react-i18next'
import { dateKey } from '../calendarDates'
import { MonthDay, MonthGrid, MonthWeekday } from '../MealPlannerPage.styles'

interface MealPlannerMonthViewProps {
  days: Date[]
  week: Date[]
  selectedDate: Date
  today: Date
  onSelectDate: (date: Date) => void
}

export function MealPlannerMonthView({
  days,
  week,
  selectedDate,
  today,
  onSelectDate,
}: MealPlannerMonthViewProps) {
  const { t, i18n } = useTranslation()
  const shortWeekday = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    weekday: 'short',
  })
  const fullDate = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'full',
  })

  return (
    <MonthGrid>
      {week.map((date) => (
        <MonthWeekday key={dateKey(date)}>
          {shortWeekday.format(date)}
        </MonthWeekday>
      ))}
      {days.map((date) => {
        const isToday = dateKey(date) === dateKey(today)
        return (
          <MonthDay
            key={dateKey(date)}
            outside={date.getMonth() !== selectedDate.getMonth()}
            today={isToday}
            aria-current={isToday ? 'date' : undefined}
            aria-label={t('mealPlanner.openWeek', {
              date: fullDate.format(date),
            })}
            onClick={() => onSelectDate(date)}
          >
            <strong>{date.getDate()}</strong>
          </MonthDay>
        )
      })}
    </MonthGrid>
  )
}
