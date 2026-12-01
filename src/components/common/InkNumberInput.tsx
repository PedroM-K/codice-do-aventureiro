import React, { useState } from 'react';

interface InkNumberInputProps {
  value?: number;
  allowEmpty?: boolean;
  allowDecimal?: boolean;
  fallbackValue?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
  title?: string;
  autoFocus?: boolean;
  'aria-label'?: string;
  onCommit: (nextValue: number | undefined) => void;
  onBlurComplete?: () => void;
  onCancel?: () => void;
}

/**
 * Input numérico manuscrito em tinta que preserva digitação livre (apagar tudo ou digitar '-')
 * sem forçar '0' no meio da escrita; normaliza limites apenas ao confirmar/sair do campo.
 */
export const InkNumberInput: React.FC<InkNumberInputProps> = ({
  value,
  allowEmpty = false,
  allowDecimal = false,
  fallbackValue = 0,
  min,
  max,
  placeholder,
  className = '',
  title,
  autoFocus = false,
  'aria-label': ariaLabel,
  onCommit,
  onBlurComplete,
  onCancel,
}) => {
  const formatProp = (val: number | undefined): string =>
    val === undefined || isNaN(val) ? '' : String(val);

  const [draft, setDraft] = useState<string>(() => formatProp(value));
  const [isFocused, setIsFocused] = useState(false);

  const clampNum = (n: number): number => {
    let res = n;
    if (min !== undefined && res < min) res = min;
    if (max !== undefined && res > max) res = max;
    return res;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(',', '.');
    const pattern = allowDecimal ? /^-?\d*(\.\d*)?$/ : /^-?\d*$/;
    if (!pattern.test(raw)) {
      return;
    }
    setDraft(raw);

    if (raw === '' && allowEmpty) {
      onCommit(undefined);
      return;
    }
    if (raw === '' || raw === '-' || raw === '.' || raw === '-.') {
      return;
    }
    const parsed = allowDecimal ? parseFloat(raw) : parseInt(raw, 10);
    if (!isNaN(parsed)) {
      onCommit(clampNum(parsed));
    }
  };

  const finalize = () => {
    setIsFocused(false);
    const trimmed = draft.trim().replace(',', '.');
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      if (allowEmpty) {
        onCommit(undefined);
        setDraft('');
      } else {
        const clamped = clampNum(fallbackValue);
        onCommit(clamped);
        setDraft(String(clamped));
      }
    } else {
      const parsed = allowDecimal ? parseFloat(trimmed) : parseInt(trimmed, 10);
      const next = isNaN(parsed) ? (allowEmpty ? undefined : clampNum(fallbackValue)) : clampNum(parsed);
      onCommit(next);
      setDraft(next === undefined ? '' : String(next));
    }
    onBlurComplete?.();
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      placeholder={placeholder}
      title={title}
      value={isFocused ? draft : formatProp(value)}
      onFocus={() => {
        setIsFocused(true);
        setDraft(formatProp(value));
      }}
      onChange={handleChange}
      onBlur={finalize}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          (e.currentTarget as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
          setIsFocused(false);
          setDraft(formatProp(value));
          onCancel?.();
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
      className={className}
    />
  );
};
