import { Typography } from '@mui/material'
import { Flex } from '../../../components/ui/layout/Flex'
import { CustomMultiSelectMenu } from '../../../components/ui/menus/CustomMultiSelectMenu'
import { CustomSelectMenu } from '../../../components/ui/menus/CustomSelectMenu'
import type {
  AiMealPlanPreferences as AiMealPlanPreferencesValue,
  AiMealPlanPreferenceOptions,
  BreakfastStyle,
  DietaryPattern,
  MealPlanAllergy,
  ProteinPreference,
} from '../hooks/useAiMealPlanMutations'

interface AiMealPlanPreferencesProps {
  preferences: AiMealPlanPreferencesValue
  options: AiMealPlanPreferenceOptions
  onChange: (preferences: AiMealPlanPreferencesValue) => void
  disabled: boolean
}

export function AiMealPlanPreferences({
  preferences,
  options,
  onChange,
  disabled,
}: AiMealPlanPreferencesProps) {
  const noneOption = {
    id: '',
    label: options.noneLabel,
  }
  const breakfastOptions = [
    noneOption,
    ...options.breakfastStyles.map(({ value, label }) => ({
      id: value,
      label,
    })),
  ]
  const proteinOptions = [
    noneOption,
    ...options.proteinPreferences.map(({ value, label }) => ({
      id: value,
      label,
    })),
  ]
  const allergyOptions = options.allergies.map(({ value, label }) => ({
    id: value,
    label,
  }))
  const dietaryPatternOptions = [
    noneOption,
    ...options.dietaryPatterns.map(({ value, label }) => ({
      id: value,
      label,
    })),
  ]

  function parseDietaryPattern(value: string): DietaryPattern | null {
    return (
      options.dietaryPatterns.find((option) => option.value === value)?.value ??
      null
    )
  }

  function parseAllergies(values: string[]): MealPlanAllergy[] {
    return values.filter((value): value is MealPlanAllergy =>
      options.allergies.some((option) => option.value === value),
    )
  }

  function parseBreakfastStyle(value: string): BreakfastStyle | null {
    return (
      options.breakfastStyles.find((option) => option.value === value)?.value ??
      null
    )
  }

  function parseProteinPreference(value: string): ProteinPreference | null {
    return (
      options.proteinPreferences.find((option) => option.value === value)
        ?.value ?? null
    )
  }

  return (
    <Flex direction="column" align="stretch" gap={1}>
      <Flex direction="column" align="flex-start" gap={0.25}>
        <Typography variant="subtitle2">{options.title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {options.description}
        </Typography>
      </Flex>
      <Flex wrap="wrap" gap={1}>
        <CustomSelectMenu
          label={options.breakfastLabel}
          options={breakfastOptions}
          value={preferences.breakfastStyle ?? ''}
          searchable={false}
          disabled={disabled}
          onChange={(value) =>
            onChange({
              ...preferences,
              breakfastStyle: parseBreakfastStyle(value),
            })
          }
        />
        <CustomSelectMenu
          label={options.lunchLabel}
          options={proteinOptions}
          value={preferences.lunchPreference ?? ''}
          searchable={false}
          disabled={disabled}
          onChange={(value) =>
            onChange({
              ...preferences,
              lunchPreference: parseProteinPreference(value),
            })
          }
        />
        <CustomSelectMenu
          label={options.dinnerLabel}
          options={proteinOptions}
          value={preferences.dinnerPreference ?? ''}
          searchable={false}
          disabled={disabled}
          onChange={(value) =>
            onChange({
              ...preferences,
              dinnerPreference: parseProteinPreference(value),
            })
          }
        />
      </Flex>
      <CustomMultiSelectMenu
        label={options.allergiesLabel}
        emptyLabel={options.allergiesNoneLabel}
        options={allergyOptions}
        value={preferences.allergies}
        disabled={disabled}
        onChange={(allergies) =>
          onChange({ ...preferences, allergies: parseAllergies(allergies) })
        }
      />
      <CustomSelectMenu
        label={options.dietaryPatternLabel}
        options={dietaryPatternOptions}
        value={preferences.dietaryPattern ?? ''}
        searchable={false}
        disabled={disabled}
        onChange={(value) =>
          onChange({
            ...preferences,
            dietaryPattern: parseDietaryPattern(value),
          })
        }
      />
      <Typography variant="caption" color="text.secondary">
        {options.allergySafetyNote}
      </Typography>
    </Flex>
  )
}
