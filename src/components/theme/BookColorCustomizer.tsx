import React from 'react';
import { Check, Moon, RotateCcw, Sun } from 'lucide-react';
import type { BookThemeConfig, ThemeMode } from '../../types/dnd';
import { DEFAULT_BOOK_THEME } from '../../constants/defaultSheet';
import { INK_ACCENT_PRESETS } from '../../constants/srd2024Data';

interface BookColorCustomizerProps {
  bookTheme: BookThemeConfig;
  theme?: ThemeMode;
  onToggleTheme?: (theme: ThemeMode) => void;
  onChange: (nextTheme: BookThemeConfig) => void;
}

export const BookColorCustomizer: React.FC<BookColorCustomizerProps> = ({
  bookTheme,
  theme = 'editorial-light',
  onToggleTheme,
  onChange,
}) => {
  const handleSelectAccent = (accentColor: string) => {
    onChange({
      ...DEFAULT_BOOK_THEME,
      accentColor,
    });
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
      </div>

      {/* Iluminação e Padrão */}
      <div className="flex items-center justify-between border-t border-[#3a2819]/25 pt-2 text-[11px] italic">
        {onToggleTheme ? (
          <button
            type="button"
            onClick={() =>
              onToggleTheme(theme === 'editorial-light' ? 'gothic-dark' : 'editorial-light')
            }
            className="inline-flex items-center gap-1 text-[#3b2816] hover:text-[var(--ink-accent)] cursor-pointer transition-colors"
          >
            {theme === 'editorial-light' ? (
              <>
                <Moon className="h-3 w-3" />
                <span>Luz Noturna</span>
              </>
            ) : (
              <>
                <Sun className="h-3 w-3" />
                <span>Luz Clássica</span>
              </>
            )}
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_BOOK_THEME })}
          className="inline-flex items-center gap-1 text-[#5c462e] hover:text-[var(--ink-accent)] cursor-pointer transition-colors"
          title="Restaurar padrão"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Padrão</span>
        </button>
      </div>
    </div>
  );
};
