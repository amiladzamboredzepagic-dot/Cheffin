import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FormTextField } from '../forms/FormTextField'
import { SelectMenuOptionRow } from './SelectMenuOptionRow'
import type { CustomSelectMenuOption } from './CustomSelectMenu'

interface CustomMultiSelectMenuProps {
  options: CustomSelectMenuOption[]
  value: string[]
  onChange: (value: string[]) => void
  label: string
  emptyLabel: string
  disabled?: boolean
}

export function CustomMultiSelectMenu({
  options,
  value,
  onChange,
  label,
  emptyLabel,
  disabled = false,
}: CustomMultiSelectMenuProps) {
  const { t } = useTranslation()

  function getOptionLabel(option: CustomSelectMenuOption) {
    return option.translationKey ? t(option.label) : option.label
  }

  return (
    <FormTextField
      select
      label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const selected = event.target.value
        onChange(
          Array.isArray(selected)
            ? selected.map(String)
            : String(selected).split(','),
        )
      }}
      sx={{
        '& .MuiSelect-icon': {
          width: 16,
          height: 16,
          top: 'calc(50% - 8px)',
          right: 10,
        },
      }}
      slotProps={{
        select: {
          multiple: true,
          IconComponent: ChevronDown,
          displayEmpty: true,
          renderValue: (selectedValue: unknown) => {
            const selectedIds = Array.isArray(selectedValue)
              ? selectedValue.map(String)
              : []
            if (selectedIds.length === 0) return emptyLabel

            return options
              .filter((option) => selectedIds.includes(option.id))
              .map(getOptionLabel)
              .join(', ')
          },
        },
      }}
    >
      {options.map((option) => (
        <SelectMenuOptionRow
          key={option.id}
          value={option.id}
          label={getOptionLabel(option)}
          selected={value.includes(option.id)}
        />
      ))}
    </FormTextField>
  )
}
