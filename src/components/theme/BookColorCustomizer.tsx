import React, { useState } from 'react';
import { Check } from 'lucide-react';
import type { BookThemeConfig, ThemeMode } from '../../types/dnd';
import { DEFAULT_BOOK_THEME } from '../../constants/defaultSheet';
import { INK_ACCENT_PRESETS } from '../../constants/srd2024Data';

interface BookColorCustomizerProps {
  bookTheme: BookThemeConfig;
  theme?: ThemeMode;
  onToggleTheme?: (theme: ThemeMode) => void;
  onChange: (nextTheme: BookThemeConfig) => void;
}

function normalizeHexInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned.toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

export const BookColorCustomizer: React.FC<BookColorCustomizerProps> = ({
  bookTheme,
  onChange,
}) => {
  const [hexDraft, setHexDraft] = useState(bookTheme.accentColor.toUpperCase());
  const [isEditingHex, setIsEditingHex] = useState(false);

  const handleSelectAccent = (accentColor: string) => {
    setHexDraft(accentColor.toUpperCase());
    onChange({
      ...DEFAULT_BOOK_THEME,
      accentColor,
    });
  };

  const handleHexChange = (value: string) => {
    const sanitized = value.replace(/[^#0-9a-fA-F]/g, '').slice(0, 7);
    const formatted = sanitized.startsWith('#') ? sanitized : `#${sanitized}`;
    setHexDraft(formatted.toUpperCase());

    const sixDigit = formatted.replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(sixDigit)) {
      onChange({
        ...DEFAULT_BOOK_THEME,
        accentColor: `#${sixDigit.toLowerCase()}`,
      });
    }
  };

  const commitHex = () => {
    setIsEditingHex(false);
    const normalized = normalizeHexInput(hexDraft);
    if (normalized) {
      handleSelectAccent(normalized);
    } else {
      setHexDraft(bookTheme.accentColor.toUpperCase());
    }
  };

  return (
    <div className="space-y-2.5 font-serif text-[#1c1209] ink-multiply">
      {/* Cor das Escritas, Bordas e Detalhes */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-[11px] italic text-[#5c462e]">
          <span className="font-semibold">Escritas & Detalhes</span>
          <span className="font-semibold text-[var(--ink-accent)]">
            {INK_ACCENT_PRESETS.find(
              (i) => i.color.toLowerCase() === bookTheme.accentColor.toLowerCase()
            )?.name || 'Livre'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5 py-0.5">
          {INK_ACCENT_PRESETS.map((ink) => {
            const active = bookTheme.accentColor.toLowerCase() === ink.color.toLowerCase();
            return (
              <button
                key={ink.id}
                type="button"
                onClick={() => handleSelectAccent(ink.color)}
                title={ink.name}
                aria-label={ink.name}
                className={`h-6 w-6 rounded-full border transition-transform cursor-pointer flex items-center justify-center ${
                  active
                    ? 'scale-110 border-[#1c1209] ring-2 ring-[#3a2819]/45'
                    : 'border-[#3a2819]/50 hover:scale-105'
                }`}
                style={{ backgroundColor: ink.color }}
              >
                {active && <Check className="h-3 w-3 text-[#f7ebd2]" />}
              </button>
            );
          })}

          <label
            title="Outra cor"
            className="relative h-6 w-6 rounded-full border border-dashed border-[#3a2819]/75 cursor-pointer overflow-hidden hover:scale-105 transition-transform"
            style={{
              background:
                'conic-gradient(from 45deg, #7a1818, #1f4b6e, #1c5436, #4f246e, #8c5a14, #7a1818)',
            }}
          >
            <input
              type="color"
              aria-label="Outra cor"
              value={bookTheme.accentColor}
              onChange={(e) => handleSelectAccent(e.target.value)}
              className="opacity-0 absolute inset-0 h-full w-full cursor-pointer"
            />
          </label>
        </div>

        {/* Código HEX manual (#000000) */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label
            htmlFor="book-accent-hex-input"
            className="font-serif italic text-[11px] text-[#5c462e]"
          >
            Código HEX
          </label>
          <div className="flex items-center gap-1.5">
            <span
              className="h-3.5 w-3.5 rounded-full border border-[#3a2819]/60 shrink-0"
              style={{ backgroundColor: bookTheme.accentColor }}
              aria-hidden="true"
            />
            <input
              id="book-accent-hex-input"
              type="text"
              inputMode="text"
              spellCheck={false}
              maxLength={7}
              value={isEditingHex ? hexDraft : bookTheme.accentColor.toUpperCase()}
              onFocus={() => {
                setIsEditingHex(true);
                setHexDraft(bookTheme.accentColor.toUpperCase());
              }}
              onChange={(e) => handleHexChange(e.target.value)}
              onBlur={commitHex}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  (e.currentTarget as HTMLInputElement).blur();
                } else if (e.key === 'Escape') {
                  setIsEditingHex(false);
                  setHexDraft(bookTheme.accentColor.toUpperCase());
                  (e.currentTarget as HTMLInputElement).blur();
                }
              }}
              placeholder="#7A1818"
              aria-label="Código hexadecimal da cor"
              className="w-[78px] bg-transparent border-b border-[var(--ink-border-soft)] hover:border-[var(--ink-accent)] focus:border-[var(--ink-accent)] text-center font-mono text-xs font-semibold tracking-wider text-[#181009] uppercase focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
