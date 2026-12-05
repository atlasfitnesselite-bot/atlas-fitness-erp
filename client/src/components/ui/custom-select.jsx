import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/**
 * A drop-in replacement for native HTML <select> elements.
 * Accepts standard select props (value, onChange, name, id, className) and <option> children,
 * but renders the premium Shadcn UI Select component.
 */
const EMPTY_OPTION_VALUE = "__EMPTY__";

function extractSelectOptions(children, collected = []) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      extractSelectOptions(child.props.children, collected);
      return;
    }
    if (child.type === "option") {
      const hasExplicitValue = child.props.value !== undefined && child.props.value !== null;
      const fallbackText =
        typeof child.props.children === "string" || typeof child.props.children === "number"
          ? String(child.props.children)
          : "";
      collected.push({
        value: hasExplicitValue ? String(child.props.value) : fallbackText,
        label: child.props.children,
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return collected;
}

export function CustomSelect({ 
  value, 
  onChange, 
  name, 
  id, 
  className, 
  children, 
  placeholder,
  disabled = false
}) {
  const options = extractSelectOptions(children);
  const emptyOption = options.find((opt) => opt.value === "");
  const selectableEmptyOption = options.find((opt) => opt.value === "" && !opt.disabled);
  const effectivePlaceholder = placeholder ?? emptyOption?.label ?? "Select an option";

  // Handle Shadcn's string-only onValueChange and bridge it back to the native onChange(e)
  const handleValueChange = (newValue) => {
    if (onChange) {
      const normalizedValue = newValue === EMPTY_OPTION_VALUE ? "" : newValue;
      // Create a synthetic event object to maintain compatibility with existing handlers
      const syntheticEvent = {
        target: {
          name: name,
          value: normalizedValue,
          id: id
        }
      };
      onChange(syntheticEvent);
    }
  };

  const stringValue = value !== null && value !== undefined ? String(value) : "";
  const selectValue =
    stringValue === "" ? (selectableEmptyOption ? EMPTY_OPTION_VALUE : "") : stringValue;

  return (
    <Select value={selectValue} onValueChange={handleValueChange} disabled={disabled}>
      <SelectTrigger id={id} className={cn("w-full", className)}>
        <SelectValue placeholder={effectivePlaceholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt, index) => {
          // Radix SelectItem disallows value="", so map non-disabled empty options to a sentinel.
          if (opt.value === "" && opt.disabled) {
            return null;
          }
          const itemValue = opt.value === "" ? EMPTY_OPTION_VALUE : opt.value;
          return (
            <SelectItem
              key={`${itemValue}-${index}`}
              value={itemValue}
              disabled={opt.disabled}
            >
              {opt.label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
