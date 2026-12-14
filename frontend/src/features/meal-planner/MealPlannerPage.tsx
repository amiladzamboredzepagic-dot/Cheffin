import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { SectionIntroduction } from '../../components/ui/layout/SectionIntroduction'
import { AiMealPlanGenerator } from './components/AiMealPlanGenerator'
import { MealPlannerCalendar } from './components/MealPlannerCalendar'
import { MealPlannerRecipeDetailsDialog } from './components/MealPlannerRecipeDetailsDialog'
import { RemovePlannedMealDialog } from './components/RemovePlannedMealDialog'
import { MealPlannerToolbar } from './components/MealPlannerToolbar'
import { MealPickerDialog } from './components/MealPickerDialog'
import type { PlannedMealRecipe } from './mealPlanner.data'
import { useMealPlannerPage } from './hooks/useMealPlannerPage'
import { PlannerContent } from './MealPlannerPage.styles'

export function MealPlannerPage() {
  const { t } = useTranslation()
  const [recipeToView, setRecipeToView] = useState<string | null>(null)
  const {
    selectedDate,
    view,
    today,
    days,
    week,
    plannedMeals,
    mealPlanError,
    mealTarget,
    mealToRemove,
    addMealError,
    removeMealError,
    removingMeal,
    movePeriod,
    goToToday,
    changeView,
    openMealPicker,
    closeMealPicker,
    selectCalendarDate,
    selectRecipe,
    requestMealRemoval,
    closeMealRemoval,
    confirmMealRemoval,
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
        <AiMealPlanGenerator
          week={week}
          today={today}
          plannedMeals={plannedMeals}
          onViewRecipe={(recipe) => setRecipeToView(recipe.id)}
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
          onViewRecipe={(recipe: PlannedMealRecipe) =>
            setRecipeToView(recipe.id)
          }
          onRemoveMeal={requestMealRemoval}
          removingMeal={removingMeal}
          onSelectDate={selectCalendarDate}
        />
      </PlannerContent>
      {recipeToView && (
        <MealPlannerRecipeDetailsDialog
          recipeId={recipeToView}
          onClose={() => setRecipeToView(null)}
        />
      )}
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
      <RemovePlannedMealDialog
        recipe={mealToRemove?.recipe ?? null}
        meal={mealToRemove?.meal ?? null}
        date={mealToRemove?.date ?? null}
        loading={removingMeal}
        error={removeMealError}
        onClose={closeMealRemoval}
        onConfirm={() => void confirmMealRemoval()}
      />
    </PageContainer>
  )
}
