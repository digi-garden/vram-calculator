import type { ReactNode } from 'react';

interface BaseProps {
  id: string;
  label: string;
  hint?: ReactNode;
}

function describedBy(id: string, hint?: ReactNode, error?: string | null) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

const controlClass =
  'mt-1 block w-full rounded-md border border-cn-border-strong bg-cn-surface px-3 py-2 text-base text-cn-text ' +
  'focus:outline-hidden focus-visible:ring-[3px] focus-visible:ring-cn-focus focus-visible:ring-offset-[3px] focus-visible:ring-offset-cn-bg';

export function SelectField({
  id,
  label,
  hint,
  value,
  onChange,
  options,
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-cn-text">
        {label}
      </label>
      <select
        id={id}
        className={`${controlClass} min-h-[44px]`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy(id, hint)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-cn-text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function NumberField({
  id,
  label,
  hint,
  value,
  onChange,
  unit,
  error,
  optional,
}: BaseProps & {
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  error?: string | null;
  optional?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-cn-text">
        {label}
        {optional && <span className="ml-2 text-xs font-normal text-cn-text-muted">（任意）</span>}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`${controlClass} min-h-[44px] ${error ? 'border-cn-error' : ''}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
        />
        {unit && <span className="mt-1 shrink-0 text-sm text-cn-text-muted">{unit}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-cn-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-cn-error">
          {error}
        </p>
      )}
    </div>
  );
}
