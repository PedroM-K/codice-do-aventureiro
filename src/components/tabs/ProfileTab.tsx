import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, Trash2, User } from 'lucide-react';
import type { CharacterSheet } from '../../types/dnd';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { FolioBalloon, FolioHeader } from '../common/ManuscriptControls';
import { InkNumberInput } from '../common/InkNumberInput';
import {
  GrimoireColophonControls,
  type GrimoireBookActions,
} from '../common/GrimoireColophonControls';
import { getNextLevelXp } from '../../utils/dndRules';
import {
  findSrdClassByName,
  SRD_BACKGROUNDS,
  SRD_CLASSES,
  SRD_ORIGIN_FEATS,
  SRD_SPECIES,
} from '../../constants/srd2024Data';

interface ProfileTabProps {
  sheet: CharacterSheet;
  page?: 'left' | 'right' | 'both';
  bookActions?: GrimoireBookActions;
  onUpdate: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onNotify?: (text: string, type?: 'error' | 'info') => void;
  onOpenBuilder?: () => void;
}

/**
 * Redimensiona e comprime o retrato no cliente para evitar que imagens pesadas inflem o JSON/IndexedDB.
 */
async function compressPortraitToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao carregar imagem selecionada.'));
      el.src = objectUrl;
    });

    const maxW = 560;
    const maxH = 700;
    const scale = Math.min(1, maxW / img.width, maxH / img.height);
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexto gráfico indisponível.');

    ctx.drawImage(img, 0, 0, w, h);
    const webpUrl = canvas.toDataURL('image/webp', 0.86);
    if (webpUrl.startsWith('data:image/webp')) {
      return webpUrl;
    }
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  sheet,
  page = 'both',
  bookActions,
  onUpdate,
  onNotify,
  onOpenBuilder,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onNotify?.('Selecione um arquivo de imagem válido (PNG, JPG ou WebP).', 'error');
      return;
    }

    try {
      const compressed = await compressPortraitToDataUrl(file);
      onUpdate((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          portrait: compressed,
        },
      }));
    } catch {
      onNotify?.('Não foi possível processar a imagem selecionada.', 'error');
    }
  };

  const handleRemovePortrait = () => {
    onUpdate((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        portrait: null,
      },
    }));
  };

  const handleProfileFieldChange = (field: keyof CharacterSheet['profile'], value: unknown) => {
    onUpdate((prev) => {
      const nextDismissed = prev.dismissedAutoFeatureIds
        ? prev.dismissedAutoFeatureIds.filter((id) => {
            if (field === 'characterClass') return !id.startsWith('auto_class_') && !id.startsWith('class_');
            if (field === 'subclass') return !id.startsWith('auto_sub_');
            if (field === 'race') return !id.startsWith('auto_species_') && !id.startsWith('species_');
            if (field === 'originFeat') return !id.startsWith('auto_feat_');
            return true;
          })
        : undefined;
      return {
        ...prev,
        dismissedAutoFeatureIds: nextDismissed,
        profile: {
          ...prev.profile,
          [field]: value,
        },
      };
    });
  };
  const currentSrdClass = findSrdClassByName(sheet.profile.characterClass);

  const leftPage = page === 'right' ? null : (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-9 lg:pr-8 py-2 sm:py-3 flex flex-col justify-between bg-transparent">
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[var(--ink-border)] transition-colors duration-200"
        size={68}
      />

      <div className="relative z-10 flex-1 flex flex-col justify-start space-y-2.5 ink-multiply">
        <div className="text-center pt-1 pb-0.5 flex flex-col items-center gap-1.5">
          <FolioHeader title="Identidade" />
          {onOpenBuilder && (
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center rounded-sm border border-[var(--ink-accent)]/45 bg-[var(--ink-accent)]/10 hover:bg-[var(--ink-accent)] hover:text-[#f4ead2] px-2.5 py-0.5 font-serif italic text-[11px] font-bold text-[var(--ink-accent)] transition-colors cursor-pointer"
            >
              <span>Criar / Evoluir</span>
            </button>
          )}
        </div>

        {/* Balão do Retrato */}
        <FolioBalloon cornerSize={18} delay={0.04} className="mx-auto py-2 px-3">
          <div className="flex flex-col items-center">
            <div
              className={`relative group w-36 h-40 sm:w-40 sm:h-44 flex items-center justify-center transition-all ${
                sheet.profile.portrait
                  ? 'bg-transparent'
                  : 'border border-dashed border-[#3a2819]/45 bg-[#3a2819]/[0.03] cursor-pointer hover:bg-[#3a2819]/[0.06]'
              }`}
              onClick={() => {
                fileInputRef.current?.click();
              }}
            >
            {sheet.profile.portrait ? (
              <div
                className="w-full h-full overflow-hidden flex items-center justify-center"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse closest-side at 50% 50%, #000 48%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0.34) 84%, transparent 99%)',
                  maskImage:
                    'radial-gradient(ellipse closest-side at 50% 50%, #000 48%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0.34) 84%, transparent 99%)',
                }}
              >
                <motion.img
                  key={sheet.profile.portrait}
                  src={sheet.profile.portrait}
                  alt={sheet.profile.name || 'Retrato'}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full h-full object-cover mix-blend-multiply sepia-[0.18] contrast-[1.04]"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-3 text-[#5c462e]">
                <User className="h-12 w-12 stroke-[1.2] mb-1.5 opacity-60" />
                <span className="font-serif italic text-xs">Retrato</span>
              </div>
            )}

            <div
              className="hidden sm:flex absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-250 ease-out flex-col items-center justify-center gap-2 p-3"
              style={{
                background:
                  'radial-gradient(ellipse closest-side at 50% 50%, rgba(26,17,9,0.68) 38%, rgba(26,17,9,0.34) 72%, transparent 98%)',
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="flex items-center gap-1.5 border border-[#c29b59] bg-[#e5d2af] px-2.5 py-1 font-serif italic text-xs font-bold text-[#1c1209] hover:bg-[#f2e4c9] active:translate-y-[1px] transition-all cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 text-[#7a1818]" />
                <span>Escolher Retrato</span>
              </button>
              {sheet.profile.portrait && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemovePortrait();
                  }}
                  className="flex items-center gap-1 border border-[#7a1818] bg-[#7a1818] px-2.5 py-1 font-serif italic text-xs text-[#f2e9d8] hover:opacity-90 active:translate-y-[1px] transition-all cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remover</span>
                </button>
              )}
            </div>
          </div>

          {/* Ações acessíveis por toque (mobile/tablet ou sempre que houver retrato) */}
          {sheet.profile.portrait && (
            <div className="mt-1 flex items-center gap-2.5 font-serif italic text-[11px] text-[#5c462e]">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="hover:text-[#181009] hover:underline cursor-pointer"
              >
                Trocar retrato
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleRemovePortrait}
                className="text-[#7a1818] hover:underline cursor-pointer"
              >
                Remover
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              void handlePortraitUpload(e);
            }}
            className="hidden"
          />
          </div>
        </FolioBalloon>

        {/* Balão de Dados Básicos */}
        <FolioBalloon cornerSize={18} delay={0.09} className="px-4 py-2.5">
          <div className="space-y-2.5">
          <div>
            <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
              Nome
            </label>
            <input
              type="text"
              value={sheet.profile.name}
              onChange={(e) => handleProfileFieldChange('name', e.target.value)}
              className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/60 hover:border-[#261b12]/85 pb-0.5 font-serif text-xl font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
              placeholder=""
            />
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Nível{sheet.profile.level > 0 && getNextLevelXp(sheet.profile.level) ? ` · Próx. ${getNextLevelXp(sheet.profile.level)?.toLocaleString('pt-BR')} XP` : ''}
              </label>
              <InkNumberInput
                allowEmpty
                min={0}
                max={20}
                fallbackValue={0}
                placeholder=""
                value={sheet.profile.level > 0 ? sheet.profile.level : undefined}
                onCommit={(val) => handleProfileFieldChange('level', val ?? 0)}
                className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/60 hover:border-[#261b12]/85 pb-0.5 font-ink-num text-lg font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
              />
            </div>

            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Antecedente
              </label>
              <input
                type="text"
                list="profile-backgrounds-list"
                value={sheet.profile.background}
                onChange={(e) => handleProfileFieldChange('background', e.target.value)}
                className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/60 hover:border-[#261b12]/85 pb-0.5 font-serif text-base font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                placeholder=""
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Classe
              </label>
              <input
                type="text"
                list="profile-classes-list"
                value={sheet.profile.characterClass}
                onChange={(e) => handleProfileFieldChange('characterClass', e.target.value)}
                className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/60 hover:border-[#261b12]/85 pb-0.5 font-serif text-base font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                placeholder=""
              />
            </div>

            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Espécie
              </label>
              <input
                type="text"
                list="profile-species-list"
                value={sheet.profile.race}
                onChange={(e) => handleProfileFieldChange('race', e.target.value)}
                className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/60 hover:border-[#261b12]/85 pb-0.5 font-serif text-base font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                placeholder=""
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Subclasse
              </label>
              <input
                type="text"
                list="profile-subclasses-list"
                value={sheet.profile.subclass || ''}
                onChange={(e) => handleProfileFieldChange('subclass', e.target.value)}
                className="w-full bg-transparent border-b-[1.2px] border-[#261b12]/50 pb-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                placeholder=""
              />
            </div>
            <div>
              <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e] tracking-wide">
                Talento
              </label>
              <input
                type="text"
                list="profile-feats-list"
                value={sheet.profile.originFeat || ''}
                onChange={(e) => handleProfileFieldChange('originFeat', e.target.value)}
                className="w-full bg-transparent border-b-[1.2px] border-[#261b12]/50 pb-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                placeholder=""
              />
            </div>
          </div>

          <datalist id="profile-classes-list">
            {SRD_CLASSES.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          <datalist id="profile-species-list">
            {SRD_SPECIES.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
          <datalist id="profile-backgrounds-list">
            {SRD_BACKGROUNDS.map((b) => (
              <option key={b.id} value={b.name} />
            ))}
          </datalist>
          <datalist id="profile-subclasses-list">
            {(currentSrdClass ? currentSrdClass.subclasses : SRD_CLASSES.flatMap((c) => c.subclasses)).map(
              (sc) => (
                <option key={sc} value={sc} />
              )
            )}
          </datalist>
          <datalist id="profile-feats-list">
            {SRD_ORIGIN_FEATS.map((f) => (
              <option key={f.name} value={f.name} />
            ))}
            <option value="Vigoroso" />
          </datalist>
          </div>
        </FolioBalloon>

        <GrimoireColophonControls actions={bookActions} className="mt-auto pt-2 pb-1 lg:ml-[54px] w-full max-w-[345px]" />
      </div>
    </div>
  );

  const rightPage = page === 'left' ? null : (
    <div className="relative h-full w-full px-2 sm:px-6 lg:pl-7 lg:pr-4 py-2 sm:py-3 flex flex-col">
      <div className="relative flex-1 flex flex-col px-4 sm:px-8 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        <div className="relative z-10 mb-3 ink-multiply">
          <FolioHeader title="Crônicas" />
        </div>

        <div className="relative z-10 flex-1 flex flex-col space-y-3 min-h-0 ink-multiply">
          <FolioBalloon cornerSize={16} delay={0.06} className="px-4 py-2.5">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e]">
                  Idade
                </label>
                <input
                  type="text"
                  value={sheet.profile.age}
                  onChange={(e) => handleProfileFieldChange('age', e.target.value)}
                  className="w-full bg-transparent border-b-[1.2px] border-[#261b12]/55 hover:border-[#261b12]/85 pb-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                  placeholder=""
                />
              </div>

              <div>
                <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e]">
                  Altura
                </label>
                <input
                  type="text"
                  value={sheet.profile.height}
                  onChange={(e) => handleProfileFieldChange('height', e.target.value)}
                  className="w-full bg-transparent border-b-[1.2px] border-[#261b12]/55 hover:border-[#261b12]/85 pb-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                  placeholder=""
                />
              </div>

              <div>
                <label className="block font-serif italic text-[11px] font-semibold text-[#5c462e]">
                  Aparência
                </label>
                <input
                  type="text"
                  value={sheet.profile.appearance}
                  onChange={(e) => handleProfileFieldChange('appearance', e.target.value)}
                  className="w-full bg-transparent border-b-[1.2px] border-[#261b12]/55 hover:border-[#261b12]/85 pb-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                  placeholder=""
                />
              </div>
            </div>
          </FolioBalloon>

          <FolioBalloon cornerSize={22} insetPx={3} delay={0.1} className="flex-1 flex flex-col min-h-0 px-4 py-2.5">
            <div className="flex-1 flex flex-col min-h-0 h-full">
              <label
                htmlFor="profile-backstory"
                className="block font-serif italic text-xs font-bold text-[var(--ink-accent)] mb-1"
              >
                Histórico
              </label>
              <textarea
                id="profile-backstory"
                value={sheet.profile.backstory}
                onChange={(e) => handleProfileFieldChange('backstory', e.target.value)}
                className="flex-1 w-full min-h-[165px] lg:min-h-[110px] bg-transparent border-t border-[var(--ink-border-soft)] py-1.5 font-serif text-[15px] text-[#181009] focus:outline-none focus:border-[var(--ink-accent)] resize-none antique-scrollbar"
                placeholder=""
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(transparent, transparent 23px, rgba(45, 31, 18, 0.22) 23px, rgba(45, 31, 18, 0.22) 24px)',
                  lineHeight: '24px',
                }}
              />
            </div>
          </FolioBalloon>

          <FolioBalloon cornerSize={22} insetPx={3} delay={0.14} className="flex-1 flex flex-col min-h-0 px-4 py-2.5">
            <div className="flex-1 flex flex-col min-h-0 h-full">
              <label
                htmlFor="profile-notes"
                className="block font-serif italic text-xs font-bold text-[var(--ink-accent)] mb-1"
              >
                Anotações
              </label>
              <textarea
                id="profile-notes"
                value={sheet.profile.notes || ''}
                onChange={(e) => handleProfileFieldChange('notes', e.target.value)}
                className="flex-1 w-full min-h-[165px] lg:min-h-[110px] bg-transparent border-t border-[var(--ink-border-soft)] py-1.5 font-serif text-[15px] text-[#181009] focus:outline-none focus:border-[var(--ink-accent)] resize-none antique-scrollbar"
                placeholder=""
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(transparent, transparent 23px, rgba(45, 31, 18, 0.22) 23px, rgba(45, 31, 18, 0.22) 24px)',
                  lineHeight: '24px',
                }}
              />
            </div>
          </FolioBalloon>
        </div>
      </div>
    </div>
  );

  if (page === 'left') return leftPage;
  if (page === 'right') return rightPage;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {leftPage}
      {rightPage}
    </div>
  );
};
