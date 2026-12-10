import { useTranslation } from 'react-i18next'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { SectionIntroduction } from '../../components/ui/layout/SectionIntroduction'
import { MealPlannerCalendar } from './components/MealPlannerCalendar'
import { MealPlannerToolbar } from './components/MealPlannerToolbar'
import { MealPickerDialog } from './components/MealPickerDialog'
import { useMealPlannerPage } from './hooks/useMealPlannerPage'
import { PlannerContent } from './MealPlannerPage.styles'

export function MealPlannerPage() {
  const { t } = useTranslation()
  const {
    selectedDate,
    view,
    today,
    days,
    week,
    plannedMeals,
    mealPlanError,
    mealTarget,
    addMealError,
    movePeriod,
    goToToday,
    changeView,
    openMealPicker,
    closeMealPicker,
    selectCalendarDate,
    selectRecipe,
  } = useMealPlannerPage()

  return (
    <PageContainer aria-labelledby="meal-planner-heading">
      <PlannerContent>
        <SectionIntroduction
          eyebrow={t('weeklyPlan.eyebrow')}
          title={`${t('weeklyPlan.headingFirst')} ${t('weeklyPlan.headingSecond')}`}
          titleId="meal-planner-heading"
          titleLevel="h1"
          description={t('weeklyPlan.previewTitle')}
        />
        <MealPlannerToolbar
          view={view}
          selectedDate={selectedDate}
          week={week}
          onMovePeriod={movePeriod}
          onToday={goToToday}
          onViewChange={changeView}
        />
        <MealPlannerCalendar
          view={view}
          days={days}
          week={week}
          selectedDate={selectedDate}
          today={today}
          plannedMeals={plannedMeals}
          mealPlanError={Boolean(mealPlanError)}
          onAddMeal={openMealPicker}
          onSelectDate={selectCalendarDate}
        />
      </PlannerContent>
      {mealTarget && (
        <MealPickerDialog
          open
          date={mealTarget.date}
          meal={mealTarget.meal}
          selectionError={addMealError}
          onClose={closeMealPicker}
          onSelect={selectRecipe}
        />
      )}
    </PageContainer>
  )
}
