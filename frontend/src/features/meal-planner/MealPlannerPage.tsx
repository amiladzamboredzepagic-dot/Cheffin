import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { ActionButton } from '../../components/ui/actions/ActionButton'
import { Flex } from '../../components/ui/layout/Flex'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { SectionIntroduction } from '../../components/ui/layout/SectionIntroduction'
import { AiMealPlanGenerator } from './components/AiMealPlanGenerator'
import { MealPlannerCalendar } from './components/MealPlannerCalendar'
import { MealPlannerRecipeDetailsDialog } from './components/MealPlannerRecipeDetailsDialog'
import { RemovePlannedMealDialog } from './components/RemovePlannedMealDialog'
import { ClearMealPlanDialog } from './components/ClearMealPlanDialog'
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
    clearRange,
    clearPlanError,
    clearingPlan,
    canClearPlan,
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
    requestClearPlan,
    closeClearPlan,
    confirmClearPlan,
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
        <Flex
          justify="space-between"
          align="flex-start"
          wrap="wrap"
          gap={1.5}
          sx={{ mb: 3 }}
        >
          <AiMealPlanGenerator
            week={week}
            today={today}
            plannedMeals={plannedMeals}
            onViewRecipe={(recipe) => setRecipeToView(recipe.id)}
          />
          <ActionButton
            type="button"
            kind="secondary"
            disabled={!canClearPlan}
            onClick={requestClearPlan}
            sx={{ px: '19px', gap: '9px', height: { xs: 40, sm: 46 } }}
            text={
              <>
                <Trash2 size={18} aria-hidden="true" />
                {t('mealPlanner.clearPlanAction')}
              </>
            }
          />
        </Flex>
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
      <ClearMealPlanDialog
        range={clearRange}
        loading={clearingPlan}
        error={clearPlanError}
        onClose={closeClearPlan}
        onConfirm={() => void confirmClearPlan()}
      />
    </PageContainer>
  )
}
