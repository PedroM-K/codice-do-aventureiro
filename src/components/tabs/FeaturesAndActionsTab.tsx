import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Copy,
  Dices,
  Moon,
  Plus,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  AbilityName,
  CharacterSheet,
  FeatureActionType,
  FeatureCategory,
  FeatureEffectType,
  FeatureRechargeType,
  RollMode,
  RollResult,
  StructuredFeature,
} from '../../types/dnd';
import {
  calcACTotal,
  calcFeaturePreview,
  executeLongRest,
  executeShortRest,
  executeStructuredFeature,
  formatModifier,
} from '../../utils/dndRules';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { InkNumberInput } from '../common/InkNumberInput';
import {
  FolioBalloon,
  FolioHeader,
  ParchmentSelect,
  VitalityHeartBadge,
  WaxSealToggle,
} from '../common/ManuscriptControls';
import {
  GrimoireColophonControls,
  type GrimoireBookActions,
} from '../common/GrimoireColophonControls';

interface FeaturesAndActionsTabProps {
  sheet: CharacterSheet;
  page?: 'left' | 'right' | 'both';
  selectedFeatureId?: string | null;
  onSelectFeature?: (id: string | null) => void;
  onEditFeatureMobile?: () => void;
  bookActions?: GrimoireBookActions;
  onUpdate: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
  onNotify?: (text: string, type?: 'error' | 'info') => void;
  onShowRollResult?: (roll: RollResult) => void;
}

type FilterCategory = 'all' | FeatureCategory;

const ACTION_OPTIONS: Array<{ value: FeatureActionType; label: string }> = [
  { value: 'action', label: 'Ação' },
  { value: 'bonus', label: 'Ação Bônus' },
  { value: 'reaction', label: 'Reação' },
  { value: 'passive', label: 'Passiva / Livre' },
];

const EFFECT_OPTIONS: Array<{ value: FeatureEffectType; label: string }> = [
  { value: 'attack', label: 'Ataque & Dano' },
  { value: 'save-cd', label: 'Salvaguarda (CD)' },
  { value: 'heal', label: 'Cura de PV' },
  { value: 'temp-hp', label: 'Vida Temporária' },
  { value: 'damage-self', label: 'Custo / Dano em PV' },
  { value: 'ac-buff', label: 'Bônus de C.A.' },
  { value: 'pool-heal', label: 'Reserva de Cura' },
  { value: 'resource', label: 'Recurso / Cargas' },
];

const CATEGORY_OPTIONS: Array<{ value: FeatureCategory; label: string }> = [
  { value: 'class', label: 'Classe' },
  { value: 'subclass', label: 'Subclasse' },
  { value: 'species', label: 'Espécie' },
  { value: 'feat', label: 'Talento / Origem' },
  { value: 'combat', label: 'Armas & Combate' },
  { value: 'custom', label: 'Personalizada' },
];

const DIE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '0', label: 'Fixo' },
  { value: '4', label: 'd4' },
  { value: '6', label: 'd6' },
  { value: '8', label: 'd8' },
  { value: '10', label: 'd10' },
  { value: '12', label: 'd12' },
];

const ABILITY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'none', label: 'Nenhum' },
  { value: 'FOR', label: 'Força (FOR)' },
  { value: 'DES', label: 'Destreza (DES)' },
  { value: 'CON', label: 'Constituição (CON)' },
  { value: 'INT', label: 'Inteligência (INT)' },
  { value: 'SAB', label: 'Sabedoria (SAB)' },
  { value: 'CAR', label: 'Carisma (CAR)' },
];

const SAVE_TARGET_OPTIONS: Array<{ value: AbilityName; label: string }> = [
  { value: 'FOR', label: 'FOR' },
  { value: 'DES', label: 'DES' },
  { value: 'CON', label: 'CON' },
  { value: 'INT', label: 'INT' },
  { value: 'SAB', label: 'SAB' },
  { value: 'CAR', label: 'CAR' },
];

const RECHARGE_OPTIONS: Array<{ value: FeatureRechargeType; label: string }> = [
  { value: 'long', label: 'Descanso Longo' },
  { value: 'short', label: 'Descanso Curto' },
  { value: 'short-one-long-all', label: '+1 Curto / Todos Longo' },
  { value: 'none', label: 'Sem Recarga' },
];

const ACTION_SHORT_LABEL: Record<FeatureActionType, string> = {
  action: 'Ação',
  bonus: 'Bônus',
  reaction: 'Reação',
  passive: 'Passiva',
};

const CATEGORY_ORDER: FeatureCategory[] = [
  'class',
  'subclass',
  'species',
  'feat',
  'combat',
  'custom',
];

const CATEGORY_SECTION_TITLE: Record<FeatureCategory, string> = {
  class: 'Classe',
  subclass: 'Subclasse',
  species: 'Espécie',
  feat: 'Talentos & Origem',
  combat: 'Armas & Combate',
  custom: 'Personalizadas',
};

const CATEGORY_TAB_LABEL: Record<FilterCategory, string> = {
  all: 'Todas',
  class: 'Classe',
  subclass: 'Subclasse',
  species: 'Espécie',
  feat: 'Talentos',
  combat: 'Armas',
  custom: 'Próprias',
};

function resolveFeatureCategory(feat: StructuredFeature): FeatureCategory {
  if (feat.category) return feat.category;
  if (feat.id.startsWith('auto_class_') || feat.id.startsWith('class_')) return 'class';
  if (feat.id.startsWith('auto_sub_')) return 'subclass';
  if (feat.id.startsWith('auto_species_') || feat.id.startsWith('species_')) return 'species';
  if (feat.id.startsWith('auto_feat_')) return 'feat';
  if (feat.id.startsWith('auto_wpn_')) return 'combat';
  return 'custom';
}

const RECHARGE_SHORT_LABEL: Record<FeatureRechargeType, string> = {
  long: 'Desc. Longo',
  short: 'Desc. Curto',
  'short-one-long-all': '+1 Curto / Longo',
  none: '',
};

function formatFeatureMetricLabel(
  feat: StructuredFeature,
  preview: ReturnType<typeof calcFeaturePreview>
): string {
  const hasFormula = feat.diceCount > 0 && feat.diceSides > 0;
  if (feat.effectType === 'attack') {
    return `Acerto ${formatModifier(preview.attackBonus)} · ${preview.formulaLabel}${feat.damageType ? ` ${feat.damageType}` : ''}`;
  }
  if (feat.effectType === 'save-cd') {
    return `CD ${preview.saveDc} (${feat.saveTargetAbility || 'DES'})${hasFormula ? ` · ${preview.formulaLabel}` : ''}`;
  }
  if (feat.effectType === 'ac-buff') {
    const val = feat.acBonusValue ?? 0;
    return `${val >= 0 ? '+' : ''}${val} C.A.`;
  }
  if (feat.effectType === 'resource' && !hasFormula) {
    return RECHARGE_SHORT_LABEL[feat.recharge] || '';
  }
  return preview.formulaLabel;
}

function isPurePassiveFeature(feat: StructuredFeature): boolean {
  return (
    feat.effectType === 'resource' &&
    feat.maxUses <= 0 &&
    (feat.diceCount <= 0 || feat.diceSides === 0)
  );
}

export const FeaturesAndActionsTab: React.FC<FeaturesAndActionsTabProps> = ({
  sheet,
  page = 'both',
  selectedFeatureId,
  onSelectFeature,
  onEditFeatureMobile,
  bookActions,
  onUpdate,
  onNotify,
  onShowRollResult,
}) => {
  const features = useMemo(() => sheet.features || [], [sheet.features]);
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(features[0]?.id || null);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [attackMode, setAttackMode] = useState<RollMode>('normal');
  const [showPresets, setShowPresets] = useState<boolean>(false);
  const [restShining, setRestShining] = useState<boolean>(false);
  const selectedId = selectedFeatureId !== undefined ? selectedFeatureId : localSelectedId;
  const setSelectedId = (id: string | null) => {
    if (onSelectFeature) {
      onSelectFeature(id);
    } else {
      setLocalSelectedId(id);
    }
  };
  const [poolAmounts, setPoolAmounts] = useState<Record<string, number>>({});
  const [hpFlash, setHpFlash] = useState<{ id: number; text: string; negative?: boolean } | null>(
    null
  );

  const availableCategories = useMemo(() => {
    const present = new Set<FeatureCategory>(features.map(resolveFeatureCategory));
    return (['all', ...CATEGORY_ORDER] as FilterCategory[]).filter(
      (cat) => cat === 'all' || present.has(cat as FeatureCategory)
    );
  }, [features]);

  const effectiveCategory: FilterCategory =
    activeCategory === 'all' || availableCategories.includes(activeCategory)
      ? activeCategory
      : 'all';

  const groupedFeatures = useMemo(() => {
    const groups = new Map<FeatureCategory, StructuredFeature[]>();
    for (const cat of CATEGORY_ORDER) {
      groups.set(cat, []);
    }
    for (const feat of features) {
      const cat = resolveFeatureCategory(feat);
      groups.get(cat)?.push(feat);
    }
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      title: CATEGORY_SECTION_TITLE[cat],
      items: groups.get(cat) || [],
    })).filter(
      (g) =>
        g.items.length > 0 &&
        (effectiveCategory === 'all' || effectiveCategory === g.category)
    );
  }, [features, effectiveCategory]);

  const flatFiltered = useMemo(
    () => groupedFeatures.flatMap((g) => g.items),
    [groupedFeatures]
  );

  const effectiveSelectedId =
    selectedId && flatFiltered.some((f) => f.id === selectedId)
      ? selectedId
      : flatFiltered[0]?.id || features[0]?.id || null;

  const selectedFeature = features.find((f) => f.id === effectiveSelectedId) || null;
  const acInfo = calcACTotal(sheet.acBase, sheet.acBonuses, sheet.overrideAc);

  const triggerHpFlash = (text: string, negative = false) => {
    const id = Date.now();
    setHpFlash({ id, text, negative });
    window.setTimeout(() => {
      setHpFlash((cur) => (cur?.id === id ? null : cur));
    }, 1500);
  };

  const handleAddFeature = (
    targetCategory?: FeatureCategory,
    preset: 'attack' | 'save-cd' | 'ac-buff' | 'heal' | 'passive' = 'heal'
  ) => {
    const chosenCat: FeatureCategory =
      targetCategory || (effectiveCategory !== 'all' ? effectiveCategory : 'custom');
    const isCombat = chosenCat === 'combat' || preset === 'attack';
    const created: StructuredFeature = {
      id: `feat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: chosenCat,
      name:
        preset === 'attack'
          ? 'Novo ataque'
          : preset === 'save-cd'
            ? 'Efeito com CD'
            : preset === 'ac-buff'
              ? 'Proteção de C.A.'
              : preset === 'passive'
                ? 'Traço passivo'
                : 'Nova habilidade',
      source: '',
      actionType:
        preset === 'passive'
          ? 'passive'
          : isCombat || preset === 'save-cd'
            ? 'action'
            : 'bonus',
      effectType:
        preset === 'passive' ? 'resource' : preset,
      diceCount: preset === 'ac-buff' || preset === 'passive' ? 0 : 1,
      diceSides: preset === 'ac-buff' || preset === 'passive' ? 0 : 8,
      abilityMod:
        isCombat
          ? 'FOR'
          : preset === 'save-cd'
            ? 'CON'
            : 'none',
      flatBonus: preset === 'heal' ? 2 : 0,
      addLevel: false,
      addProficiency: isCombat || preset === 'save-cd',
      saveTargetAbility: preset === 'save-cd' ? 'DES' : undefined,
      acBonusValue: preset === 'ac-buff' ? 2 : undefined,
      maxUses: isCombat || preset === 'passive' ? 0 : 1,
      currentUses: isCombat || preset === 'passive' ? 0 : 1,
      recharge: isCombat || preset === 'passive' ? 'none' : 'long',
      description: '',
    };
    onUpdate((prev) => ({
      ...prev,
      features: [created, ...(prev.features || [])],
    }));
    setCollapsedCategories((p) => ({ ...p, [chosenCat]: false }));
    setShowPresets(false);
    setSelectedId(created.id);
    onEditFeatureMobile?.();
    onNotify?.('Nova habilidade adicionada.');
  };

  const handleDuplicateFeature = (feat: StructuredFeature) => {
    const copyCat = resolveFeatureCategory(feat);
    const cloned: StructuredFeature = {
      ...feat,
      id: `feat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      autoKey: undefined,
      userModified: undefined,
      category: copyCat,
      acBuffActive: false,
      name: `${feat.name} (cópia)`,
    };
    onUpdate((prev) => ({
      ...prev,
      features: [cloned, ...(prev.features || [])],
    }));
    setSelectedId(cloned.id);
    onNotify?.('Habilidade duplicada para edição livre.');
  };

  const handleUpdateFeature = (
    id: string,
    patch: Partial<StructuredFeature>,
    markCustomEdit = true
  ) => {
    onUpdate((prev) => ({
      ...prev,
      features: (prev.features || []).map((f) => {
        if (f.id !== id) return f;
        const next: StructuredFeature = { ...f, ...patch };
        if (markCustomEdit && (f.autoKey || f.id.startsWith('auto_') || f.id.startsWith('class_'))) {
          next.userModified = true;
        }
        return next;
      }),
    }));
  };

  const handleDeleteFeature = (id: string) => {
    onUpdate((prev) => {
      const target = (prev.features || []).find((f) => f.id === id);
      const nextBonuses =
        target?.effectType === 'ac-buff'
          ? prev.acBonuses.filter((b) => b.id !== `feat_ac_${id}`)
          : prev.acBonuses;
      const isAuto = Boolean(
        target?.autoKey || id.startsWith('auto_') || id.startsWith('class_') || id.startsWith('species_')
      );
      const nextDismissed = isAuto
        ? Array.from(new Set([...(prev.dismissedAutoFeatureIds || []), id]))
        : prev.dismissedAutoFeatureIds;

      return {
        ...prev,
        acBonuses: nextBonuses,
        dismissedAutoFeatureIds: nextDismissed,
        features: (prev.features || []).filter((f) => f.id !== id),
      };
    });
  };

  const handleExecute = (
    feature: StructuredFeature,
    useFixedAverage = false,
    modeOverride?: RollMode
  ) => {
    const res = executeStructuredFeature(sheet, feature.id, {
      poolAmount: poolAmounts[feature.id] ?? 5,
      useFixedAverage,
      mode: modeOverride ?? attackMode,
    });
    onUpdate(() => res.updatedSheet);
    if (res.hpDelta && res.hpDelta !== 0) {
      triggerHpFlash(res.hpDelta > 0 ? `+${res.hpDelta} PV` : `${res.hpDelta} PV`, res.hpDelta < 0);
    } else if (res.tempHpApplied !== undefined) {
      triggerHpFlash(`+${res.tempHpApplied} Temp.`);
    }
    if (res.rollResult && onShowRollResult) {
      onShowRollResult(res.rollResult);
    }
    onNotify?.(res.summaryText);
  };

  const handleQuickRest = (kind: 'short' | 'long') => {
    setRestShining(true);
    window.setTimeout(() => setRestShining(false), 1000);
    if (kind === 'short') {
      const { updatedSheet } = executeShortRest(sheet);
      onUpdate(() => updatedSheet);
      onNotify?.('Descanso curto concluído.');
    } else {
      onUpdate((prev) => executeLongRest(prev));
      onNotify?.('Descanso longo concluído.');
    }
  };

  const selectedPreview = useMemo(
    () => (selectedFeature ? calcFeaturePreview(selectedFeature, sheet) : null),
    [selectedFeature, sheet]
  );

  const hpRatio = sheet.hpMax > 0 ? sheet.hpCurrent / sheet.hpMax : 1;
  const isCriticalHp = sheet.hpMax > 0 && sheet.hpCurrent <= 0;
  const isLowHp = sheet.hpMax > 0 && sheet.hpCurrent > 0 && hpRatio <= 0.35;

  const leftPage = page === 'right' ? null : (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-9 lg:pr-8 py-2 sm:py-3 flex flex-col justify-between bg-transparent">
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[var(--ink-border)] transition-colors duration-200"
        size={68}
      />

      <div className="relative z-10 flex-1 flex flex-col min-h-0 space-y-2.5 ink-multiply">
        <FolioHeader title="Habilidades" />

        {/* Balão de Estado Vital & Descanso */}
        <FolioBalloon
          cornerSize={20}
          className={`transition-shadow ${
            restShining
              ? 'animate-rest-shimmer'
              : isCriticalHp
                ? 'animate-vital-critical bg-[#e8c6ba]/45'
                : isLowHp
                  ? 'bg-[#ebd0be]/40'
                  : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <VitalityHeartBadge hpCurrent={sheet.hpCurrent} hpMax={sheet.hpMax} size={17} />
              <span className="font-ink-num text-base font-bold text-[#181009]">
                {sheet.hpMax === 0 && sheet.hpCurrent === 0 ? '—' : sheet.hpCurrent}
                <span className="text-xs font-normal text-[#5c462e]">
                  /{sheet.hpMax > 0 ? sheet.hpMax : '—'} PV
                </span>
              </span>
              {sheet.tempHpActive && sheet.tempHpCurrent > 0 && (
                <span className="font-ink-num text-xs font-bold text-[#7a4f0a]">
                  (+{sheet.tempHpCurrent} Temp)
                </span>
              )}
              <span className="font-ink-num text-xs font-bold text-[#1f444f] inline-flex items-center gap-0.5 ml-1">
                <Shield className="h-3 w-3" /> {acInfo.total > 0 || acInfo.isOverridden ? acInfo.total : '—'}
              </span>
            </div>

            <AnimatePresence>
              {hpFlash && (
                <motion.span
                  key={hpFlash.id}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: -2, scale: 1.05 }}
                  exit={{ opacity: 0, y: -12 }}
                  className={`font-ink-num text-xs font-bold ${
                    hpFlash.negative ? 'text-[#8b1414]' : 'text-[#1c5937]'
                  }`}
                >
                  {hpFlash.text}
                </motion.span>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-2.5 font-serif italic text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickRest('short')}
                className="inline-flex items-center gap-1 text-[#6e460d] hover:text-[var(--ink-accent)] cursor-pointer"
                title="Descanso Curto"
              >
                <Sun className="h-3 w-3" />
                <span>Curto</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickRest('long')}
                className="inline-flex items-center gap-1 text-[#452466] hover:text-[var(--ink-accent)] cursor-pointer"
                title="Descanso Longo"
              >
                <Moon className="h-3 w-3" />
                <span>Longo</span>
              </button>
            </div>
          </div>
        </FolioBalloon>

        {/* Barra de Filtros por Origem & Criação */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#261b12]/40 pb-1.5 text-xs font-serif">
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-[1px]">
            {availableCategories.map((cat) => {
              const selected = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`relative italic text-[11.5px] pb-0.5 shrink-0 cursor-pointer transition-colors ${
                    selected
                      ? 'font-bold text-[var(--ink-accent)]'
                      : 'text-[#5c462e] hover:text-[#181009]'
                  }`}
                >
                  {CATEGORY_TAB_LABEL[cat]}
                  {selected && (
                    <motion.span
                      layoutId="feature-category-rule"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--ink-accent)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowPresets((v) => !v)}
            className="inline-flex items-center gap-1 italic font-bold text-[var(--ink-accent)] hover:underline shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova</span>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {showPresets && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-1.5 border border-[#3a2819]/30 bg-[#f6ecd4]/60 px-2.5 py-1.5 text-[11px] font-serif italic">
                {(
                  [
                    { id: 'attack', label: 'Ataque' },
                    { id: 'save-cd', label: 'Salvaguarda CD' },
                    { id: 'heal', label: 'Cura' },
                    { id: 'ac-buff', label: 'Buff C.A.' },
                    { id: 'passive', label: 'Passiva' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAddFeature(undefined, preset.id)}
                    className="border border-[#3a2819]/40 bg-[#e8d5b3]/50 px-2 py-0.5 font-semibold text-[#181009] hover:border-[var(--ink-accent)] hover:text-[var(--ink-accent)] cursor-pointer transition-colors"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lista de Habilidades Agrupadas & Separadas em Balões */}
        <div className="flex-1 min-h-0 overflow-y-auto antique-scrollbar pr-1 pl-0.5 space-y-3 py-1.5">
          {groupedFeatures.length === 0 ? (
            <FolioBalloon cornerSize={18} className="my-2 text-center py-6">
              <div className="font-serif italic text-sm text-[#6e5843] space-y-2">
                <p>Nenhuma habilidade.</p>
                <button
                  type="button"
                  onClick={() => handleAddFeature()}
                  className="text-xs font-bold text-[var(--ink-accent)] underline cursor-pointer"
                >
                  + Criar
                </button>
              </div>
            </FolioBalloon>
          ) : (
            groupedFeatures.map((group) => {
              const isCollapsed =
                effectiveCategory === 'all' && Boolean(collapsedCategories[group.category]);

              return (
                <div key={group.category} className="space-y-1.5">
                  {effectiveCategory === 'all' && (
                    <div className="flex items-center justify-between border-b border-[var(--ink-border-soft)] pb-0.5 px-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCategories((prev) => ({
                            ...prev,
                            [group.category]: !prev[group.category],
                          }))
                        }
                        className="flex items-center gap-1.5 font-serif italic text-[11px] font-bold tracking-wide text-[var(--ink-accent)] hover:opacity-80 cursor-pointer transition-colors"
                      >
                        <ChevronDown
                          className={`h-3 w-3 transition-transform ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                        />
                        <span>{group.title}</span>
                        <span className="font-ink-num text-[10px] font-semibold text-[#6e5843]">
                          ({group.items.length})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddFeature(group.category)}
                        className="font-serif italic text-[10.5px] text-[#6e5843] hover:text-[var(--ink-accent)] cursor-pointer"
                        title={`Adicionar habilidade em ${group.title}`}
                      >
                        + Adicionar
                      </button>
                    </div>
                  )}

                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="space-y-2 py-1 overflow-hidden"
                      >
                        {group.items.map((feat) => {
                          const preview = calcFeaturePreview(feat, sheet);
                          const isSelected = feat.id === effectiveSelectedId;
                          const isPassiveOnly = isPurePassiveFeature(feat);
                          const outOfUses =
                            feat.maxUses > 0 && feat.currentUses <= 0 && feat.effectType !== 'ac-buff';

                          const metricLabel = formatFeatureMetricLabel(feat, preview);

                          return (
                            <div
                              key={feat.id}
                              onClick={() => setSelectedId(feat.id)}
                              style={{
                                backgroundColor: isSelected
                                  ? 'var(--balloon-bg-active)'
                                  : 'var(--balloon-bg)',
                              }}
                              className={`relative px-4 py-2.5 transition-[transform,background-color,opacity,box-shadow] duration-150 hover:-translate-y-[1.5px] cursor-pointer ${
                                restShining && feat.maxUses > 0 ? 'animate-rest-shimmer ' : ''
                              }${
                                outOfUses ? 'opacity-60 ' : ''
                              }${
                                isSelected
                                  ? 'shadow-[0_3px_10px_rgba(36,23,12,0.16)]'
                                  : 'hover:shadow-[0_2px_7px_rgba(36,23,12,0.1)]'
                              }`}
                            >
                              <RightPageBaroqueFrame
                                cornerSize={isSelected ? 22 : 18}
                                insetPx={2.5}
                                variant={isSelected ? 'default' : 'subtle'}
                              />

                              <div className="relative z-10 flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline gap-1.5">
                                    <span className="font-serif font-bold text-[13.5px] text-[#181009] truncate">
                                      {feat.name}
                                    </span>
                                    <span className="border border-[#3a2819]/30 bg-[#f6ecd4]/55 px-1.5 py-[0.5px] font-serif italic text-[9.5px] text-[#5c462e]">
                                      {ACTION_SHORT_LABEL[feat.actionType]}
                                    </span>
                                    {feat.source && (
                                      <span className="font-serif italic text-[10px] text-[#452466] truncate">
                                        {feat.source}
                                      </span>
                                    )}
                                    {onEditFeatureMobile && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedId(feat.id);
                                          onEditFeatureMobile();
                                        }}
                                        className="lg:hidden ml-auto font-serif italic text-[10px] font-bold text-[var(--ink-accent)] underline cursor-pointer"
                                      >
                                        Editar
                                      </button>
                                    )}
                                  </div>

                                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                                    {!isPassiveOnly ? (
                                      metricLabel ? (
                                        <span className="font-ink-num font-semibold text-[#3b2816]">
                                          {metricLabel}
                                        </span>
                                      ) : null
                                    ) : (
                                      feat.description && (
                                        <span className="font-serif italic text-[11px] text-[#5c462e] line-clamp-1">
                                          {feat.description}
                                        </span>
                                      )
                                    )}

                                    {feat.maxUses > 0 && feat.effectType !== 'pool-heal' && (
                                      <div
                                        className="inline-flex items-center gap-1"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {feat.maxUses <= 6 ? (
                                          Array.from({ length: feat.maxUses }).map((_, idx) => {
                                            const filled = idx < feat.currentUses;
                                            return (
                                              <button
                                                key={idx}
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateFeature(
                                                    feat.id,
                                                    { currentUses: filled ? idx : idx + 1 },
                                                    false
                                                  )
                                                }
                                                aria-label={`Carga ${idx + 1} de ${feat.name}`}
                                                className={`h-2.5 w-2.5 rounded-full border border-[var(--ink-accent)] transition-transform hover:scale-115 cursor-pointer ${
                                                  filled ? 'bg-[var(--ink-accent)]' : 'bg-transparent'
                                                }`}
                                              />
                                            );
                                          })
                                        ) : (
                                          <span className="font-ink-num text-[10.5px] font-bold text-[var(--ink-accent)]">
                                            {feat.currentUses}/{feat.maxUses}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {!isPassiveOnly && feat.description && (
                                    <p className="mt-0.5 font-serif italic text-[10.5px] text-[#5c462e]/90 line-clamp-1">
                                      {feat.description}
                                    </p>
                                  )}
                                </div>

                                <div
                                  className="shrink-0 flex items-center gap-1 pt-0.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {feat.effectType === 'pool-heal' ? (
                                    <div className="flex items-center gap-1">
                                      <InkNumberInput
                                        min={1}
                                        max={Math.max(1, feat.currentUses)}
                                        fallbackValue={5}
                                        value={poolAmounts[feat.id] ?? 5}
                                        onCommit={(v) =>
                                          setPoolAmounts((p) => ({ ...p, [feat.id]: Math.max(1, v ?? 5) }))
                                        }
                                        aria-label={`PV a curar com ${feat.name}`}
                                        className="w-8 bg-transparent border-b border-[#3a2819]/50 text-center font-ink-num text-xs font-bold text-[#181009] focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        disabled={outOfUses}
                                        onClick={() => handleExecute(feat)}
                                        className="border border-[#1f444f]/60 bg-[#f6ecd4]/80 hover:bg-[#1f444f] hover:text-[#f6ecd4] disabled:opacity-40 px-2 py-0.5 font-serif italic text-[11px] font-bold text-[#1f444f] transition-colors cursor-pointer"
                                      >
                                        Curar
                                      </button>
                                    </div>
                                  ) : isPassiveOnly ? null : (
                                    <button
                                      type="button"
                                      disabled={outOfUses}
                                      onClick={() => handleExecute(feat)}
                                      className={`inline-flex items-center gap-1 border px-2 py-0.5 font-serif italic text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                                        feat.effectType === 'ac-buff' && feat.acBuffActive
                                          ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f6ecd4]'
                                          : 'border-[#3a2819]/45 bg-[#f6ecd4]/75 text-[#1c1209] hover:border-[var(--ink-accent)] hover:text-[var(--ink-accent)]'
                                      }`}
                                    >
                                      {feat.effectType === 'attack' || feat.effectType === 'save-cd' ? (
                                        <>
                                          <Dices className="h-3 w-3" />
                                          <span>Rolar</span>
                                        </>
                                      ) : feat.effectType === 'ac-buff' ? (
                                        <span>{feat.acBuffActive ? 'Ativo' : 'Ativar'}</span>
                                      ) : feat.effectType === 'resource' ? (
                                        <span>Usar</span>
                                      ) : (
                                        <span>Aplicar</span>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        <GrimoireColophonControls
          actions={bookActions}
          className="mt-auto pt-2 pb-1 lg:ml-[54px] w-full max-w-[345px]"
        />
      </div>
    </div>
  );

  const selectedCategory: FeatureCategory = selectedFeature
    ? resolveFeatureCategory(selectedFeature)
    : 'custom';

  const rightPage = page === 'left' ? null : (
    <div className="relative h-full w-full px-2 sm:px-6 lg:pl-7 lg:pr-4 py-2 sm:py-3 flex flex-col">
      <div className="relative flex-1 flex flex-col px-4 sm:px-8 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        <FolioHeader title="Editor" className="mb-2.5" />

        {!selectedFeature || !selectedPreview ? (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 ink-multiply">
            <FolioBalloon cornerSize={18} className="max-w-xs w-full text-center py-6">
              <p className="font-serif italic text-sm text-[#6e5843]">
                Selecione ou crie uma habilidade.
              </p>
            </FolioBalloon>
          </div>
        ) : (
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto antique-scrollbar pr-1 space-y-2.5 ink-multiply">
            {/* Balão 1: Identificação, Categoria, Ação & Efeito */}
            <FolioBalloon cornerSize={16}>
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-6">
                    <label className="block font-serif italic text-[10.5px] font-semibold text-[#5c462e]">
                      Nome
                    </label>
                    <input
                      type="text"
                      value={selectedFeature.name}
                      onChange={(e) =>
                        handleUpdateFeature(selectedFeature.id, { name: e.target.value })
                      }
                      className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/55 pb-0.5 font-serif text-sm font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-serif italic text-[10.5px] font-semibold text-[#5c462e] mb-0.5">
                      Categoria
                    </label>
                    <ParchmentSelect
                      ariaLabel="Categoria da habilidade"
                      value={selectedCategory}
                      options={CATEGORY_OPTIONS}
                      onChange={(v) =>
                        handleUpdateFeature(selectedFeature.id, {
                          category: v as FeatureCategory,
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-serif italic text-[10.5px] font-semibold text-[#5c462e]">
                      Origem
                    </label>
                    <input
                      type="text"
                      value={selectedFeature.source || ''}
                      placeholder=""
                      onChange={(e) =>
                        handleUpdateFeature(selectedFeature.id, { source: e.target.value })
                      }
                      className="w-full bg-transparent border-b-[1.4px] border-[#261b12]/55 pb-0.5 font-serif text-xs font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-serif italic text-[10.5px] font-semibold text-[#5c462e] mb-0.5">
                      Ação
                    </label>
                    <ParchmentSelect
                      ariaLabel="Tipo de ação da habilidade"
                      value={selectedFeature.actionType}
                      options={ACTION_OPTIONS}
                      onChange={(v) =>
                        handleUpdateFeature(selectedFeature.id, {
                          actionType: v as FeatureActionType,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block font-serif italic text-[10.5px] font-semibold text-[#5c462e] mb-0.5">
                      Efeito
                    </label>
                    <ParchmentSelect
                      ariaLabel="Efeito automático da habilidade"
                      value={selectedFeature.effectType}
                      options={EFFECT_OPTIONS}
                      onChange={(v) =>
                        handleUpdateFeature(selectedFeature.id, {
                          effectType: v as FeatureEffectType,
                          acBonusValue:
                            v === 'ac-buff'
                              ? (selectedFeature.acBonusValue ?? 2)
                              : selectedFeature.acBonusValue,
                          saveTargetAbility:
                            v === 'save-cd'
                              ? (selectedFeature.saveTargetAbility ?? 'DES')
                              : selectedFeature.saveTargetAbility,
                          addProficiency:
                            v === 'save-cd' ? true : selectedFeature.addProficiency,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </FolioBalloon>

            {/* Balão 2: Fórmula, CD de Salvaguarda, Bônus na C.A. ou Reserva */}
            {selectedFeature.effectType === 'ac-buff' ? (
              <FolioBalloon cornerSize={16}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-serif italic text-xs font-semibold text-[#3b2816]">
                    Bônus na C.A.
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-ink-num text-sm font-bold text-[#1f444f]">C.A.</span>
                      <InkNumberInput
                        min={-10}
                        max={20}
                        fallbackValue={2}
                        value={selectedFeature.acBonusValue ?? 2}
                        onCommit={(val) =>
                          handleUpdateFeature(selectedFeature.id, { acBonusValue: val ?? 2 })
                        }
                        aria-label="Valor de bônus de C.A."
                        className="w-12 bg-transparent border-b-[1.4px] border-[#3a2819]/60 text-center font-ink-num text-lg font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    </div>
                  </div>
                </div>
              </FolioBalloon>
            ) : selectedFeature.effectType === 'pool-heal' ? (
              <FolioBalloon cornerSize={16}>
                <div className="flex items-center justify-between gap-3 text-xs font-serif">
                  <span className="italic font-semibold text-[#5c462e]">Reserva de Cura</span>
                  <span className="font-ink-num text-sm font-bold text-[#1f444f]">
                    {selectedFeature.currentUses} / {selectedFeature.maxUses} PV
                  </span>
                </div>
              </FolioBalloon>
            ) : (
              <FolioBalloon cornerSize={16}>
                <div className="space-y-2">
                  {selectedFeature.effectType === 'save-cd' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2819]/25 pb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-ink-num text-sm font-bold text-[var(--ink-accent)] border border-[var(--ink-accent)]/40 bg-[#f6ecd4]/75 px-2 py-0.5">
                          CD {selectedPreview.saveDc}
                        </span>
                        <span className="font-serif italic text-[11px] text-[#5c462e]">Alvo:</span>
                        <div className="w-16">
                          <ParchmentSelect
                            ariaLabel="Salvaguarda do alvo"
                            value={selectedFeature.saveTargetAbility || 'DES'}
                            options={SAVE_TARGET_OPTIONS}
                            onChange={(v) =>
                              handleUpdateFeature(selectedFeature.id, {
                                saveTargetAbility: v as AbilityName,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-serif italic text-[#5c462e]">
                        <span>Ajuste CD</span>
                        <InkNumberInput
                          min={-10}
                          max={20}
                          fallbackValue={0}
                          value={selectedFeature.saveDcBonus ?? 0}
                          onCommit={(val) =>
                            handleUpdateFeature(selectedFeature.id, { saveDcBonus: val ?? 0 })
                          }
                          aria-label="Ajuste extra na CD"
                          className="w-9 bg-transparent border-b border-[#3a2819]/50 text-center font-ink-num text-xs font-bold text-[#181009] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-2 items-end">
                    <div>
                      <label className="block font-serif italic text-[10px] text-[#5c462e]">
                        Qtd.
                      </label>
                      <InkNumberInput
                        min={0}
                        max={20}
                        fallbackValue={0}
                        value={selectedFeature.diceCount}
                        onCommit={(val) =>
                          handleUpdateFeature(selectedFeature.id, {
                            diceCount: Math.max(0, Math.min(20, val ?? 0)),
                          })
                        }
                        aria-label="Quantidade de dados"
                        className="w-full bg-transparent border-b-[1.4px] border-[#3a2819]/55 text-center font-ink-num text-base font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    </div>

                    <div>
                      <label className="block font-serif italic text-[10px] text-[#5c462e] mb-0.5">
                        Dado
                      </label>
                      <ParchmentSelect
                        ariaLabel="Lados do dado"
                        value={String(selectedFeature.diceSides)}
                        options={DIE_OPTIONS}
                        onChange={(v) =>
                          handleUpdateFeature(selectedFeature.id, {
                            diceSides: Number(v) as 0 | 4 | 6 | 8 | 10 | 12,
                          })
                        }
                      />
                    </div>

                    <div>
                      <label className="block font-serif italic text-[10px] text-[#5c462e] mb-0.5">
                        {selectedFeature.effectType === 'save-cd' ? 'Atributo CD' : 'Atributo'}
                      </label>
                      <ParchmentSelect
                        ariaLabel="Modificador de atributo"
                        value={selectedFeature.abilityMod || 'none'}
                        options={ABILITY_OPTIONS}
                        onChange={(v) =>
                          handleUpdateFeature(selectedFeature.id, {
                            abilityMod: v as AbilityName | 'none',
                          })
                        }
                      />
                    </div>

                    <div>
                      <label className="block font-serif italic text-[10px] text-[#5c462e]">
                        Bônus
                      </label>
                      <InkNumberInput
                        min={-20}
                        max={99}
                        fallbackValue={0}
                        value={selectedFeature.flatBonus}
                        onCommit={(val) =>
                          handleUpdateFeature(selectedFeature.id, { flatBonus: val ?? 0 })
                        }
                        aria-label="Bônus fixo numérico"
                        className="w-full bg-transparent border-b-[1.4px] border-[#3a2819]/55 text-center font-ink-num text-base font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <WaxSealToggle
                        checked={Boolean(selectedFeature.addLevel)}
                        onChange={(next) =>
                          handleUpdateFeature(selectedFeature.id, { addLevel: next })
                        }
                        label={`+ Nível (${sheet.profile.level || 0})`}
                      />
                      <WaxSealToggle
                        checked={Boolean(selectedFeature.addProficiency)}
                        onChange={(next) =>
                          handleUpdateFeature(selectedFeature.id, { addProficiency: next })
                        }
                        label="+ Proficiência"
                      />
                    </div>

                    {(selectedFeature.effectType === 'attack' ||
                      selectedFeature.effectType === 'save-cd') && (
                      <div className="flex items-center gap-1.5">
                        <span className="font-serif italic text-[10px] text-[#5c462e]">Tipo:</span>
                        <input
                          type="text"
                          value={selectedFeature.damageType || ''}
                          onChange={(e) =>
                            handleUpdateFeature(selectedFeature.id, {
                              damageType: e.target.value,
                            })
                          }
                          placeholder="Dano..."
                          className="w-20 bg-transparent border-b border-[#3a2819]/45 pb-0.5 font-serif text-[11px] text-[#181009] placeholder:text-[#75624e]/70 focus:outline-none focus:border-[var(--ink-accent)]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </FolioBalloon>
            )}

            {/* Balão 3: Usos & Recarga */}
            <FolioBalloon cornerSize={16}>
              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-2.5 items-end">
                  <div>
                    <label className="block font-serif italic text-[10px] text-[#5c462e]">
                      Usos máx.
                    </label>
                    <InkNumberInput
                      min={0}
                      max={200}
                      fallbackValue={0}
                      value={selectedFeature.maxUses}
                      onCommit={(val) => {
                        const maxUses = Math.max(0, val ?? 0);
                        handleUpdateFeature(selectedFeature.id, {
                          maxUses,
                          currentUses:
                            maxUses > 0 ? Math.min(selectedFeature.currentUses, maxUses) : 0,
                        });
                      }}
                      aria-label="Usos máximos"
                      className="w-full bg-transparent border-b-[1.4px] border-[#3a2819]/55 text-center font-ink-num text-base font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  </div>

                  <div>
                    <label className="block font-serif italic text-[10px] text-[#5c462e]">
                      Atuais
                    </label>
                    <InkNumberInput
                      min={0}
                      max={200}
                      fallbackValue={0}
                      value={selectedFeature.currentUses}
                      onCommit={(val) =>
                        handleUpdateFeature(
                          selectedFeature.id,
                          {
                            currentUses: Math.max(
                              0,
                              selectedFeature.maxUses > 0
                                ? Math.min(selectedFeature.maxUses, val ?? 0)
                                : val ?? 0
                            ),
                          },
                          false
                        )
                      }
                      aria-label="Cargas atuais"
                      className="w-full bg-transparent border-b-[1.4px] border-[#3a2819]/55 text-center font-ink-num text-base font-bold text-[var(--ink-accent)] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  </div>

                  <div>
                    <label className="block font-serif italic text-[10px] text-[#5c462e] mb-0.5">
                      Recarga
                    </label>
                    <ParchmentSelect
                      ariaLabel="Recarga da habilidade"
                      value={selectedFeature.recharge}
                      options={RECHARGE_OPTIONS}
                      onChange={(v) =>
                        handleUpdateFeature(selectedFeature.id, {
                          recharge: v as FeatureRechargeType,
                        })
                      }
                    />
                  </div>
                </div>

                {selectedFeature.maxUses > 0 && selectedFeature.maxUses <= 10 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {Array.from({ length: selectedFeature.maxUses }).map((_, idx) => {
                      const filled = idx < selectedFeature.currentUses;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            handleUpdateFeature(
                              selectedFeature.id,
                              { currentUses: filled ? idx : idx + 1 },
                              false
                            )
                          }
                          aria-label={`Alternar uso ${idx + 1}`}
                          className={`h-3 w-3 rounded-full border border-[var(--ink-accent)] transition-transform hover:scale-115 cursor-pointer ${
                            filled ? 'bg-[var(--ink-accent)]' : 'bg-transparent'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </FolioBalloon>

            {/* Balão 4: Notas & Execução */}
            <FolioBalloon cornerSize={16}>
              <div className="space-y-2">
                <div>
                  <label className="block font-serif italic text-[10px] text-[#5c462e] mb-0.5">
                    Notas
                  </label>
                  <textarea
                    rows={2}
                    value={selectedFeature.description}
                    onChange={(e) =>
                      handleUpdateFeature(selectedFeature.id, { description: e.target.value })
                    }
                    className="w-full bg-transparent border-t border-b border-[#3a2819]/30 py-1 font-serif text-xs leading-relaxed text-[#181009] focus:outline-none focus:border-[var(--ink-accent)] resize-none antique-scrollbar"
                    placeholder=""
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="text-xs font-serif">
                    {isPurePassiveFeature(selectedFeature) ? (
                      <span className="italic text-[#5c462e]">Passiva</span>
                    ) : (
                      <>
                        <strong className="font-ink-num text-[#181009]">
                          {formatFeatureMetricLabel(selectedFeature, selectedPreview)}
                        </strong>
                        {selectedFeature.diceCount > 0 && selectedFeature.diceSides > 0 && (
                          <span className="font-ink-num text-[11px] text-[#5c462e] ml-1.5">
                            ({selectedPreview.min}–{selectedPreview.max} · méd {selectedPreview.avg})
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedFeature.effectType === 'attack' && (
                      <div className="inline-flex items-center border border-[#3a2819]/35 bg-[#f6ecd4]/65 font-serif italic text-[10.5px]">
                        {(
                          [
                            { id: 'normal', label: 'Normal' },
                            { id: 'advantage', label: 'Vant.' },
                            { id: 'disadvantage', label: 'Desv.' },
                          ] as Array<{ id: RollMode; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAttackMode(opt.id)}
                            className={`px-1.5 py-0.5 cursor-pointer transition-colors ${
                              attackMode === opt.id
                                ? 'bg-[#3a2819] text-[#f6ecd4] font-bold'
                                : 'text-[#5c462e] hover:text-[#181009]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {selectedFeature.diceCount > 0 &&
                      selectedFeature.diceSides > 0 &&
                      (selectedFeature.effectType === 'heal' ||
                        selectedFeature.effectType === 'temp-hp') && (
                        <button
                          type="button"
                          onClick={() => handleExecute(selectedFeature, true)}
                          className="border border-[#3a2819]/45 px-2 py-1 font-serif italic text-xs font-bold text-[#3b2816] hover:border-[var(--ink-accent)] hover:text-[var(--ink-accent)] cursor-pointer"
                        >
                          Média ({selectedPreview.avg})
                        </button>
                      )}

                    {!isPurePassiveFeature(selectedFeature) && (
                      <button
                        type="button"
                        onClick={() => handleExecute(selectedFeature, false)}
                        className="border border-[var(--ink-accent)] bg-[var(--ink-accent)] px-3 py-1 font-serif text-xs font-bold text-[#f6ecd4] hover:opacity-90 cursor-pointer"
                      >
                        {selectedFeature.effectType === 'attack' ||
                        selectedFeature.effectType === 'save-cd'
                          ? 'Rolar'
                          : selectedFeature.effectType === 'ac-buff'
                            ? selectedFeature.acBuffActive
                              ? 'Desativar'
                              : 'Ativar'
                            : selectedFeature.effectType === 'resource'
                              ? 'Usar'
                              : 'Aplicar'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDuplicateFeature(selectedFeature)}
                      className="inline-flex items-center gap-1 font-serif italic text-xs text-[#3b2816] hover:text-[var(--ink-accent)] hover:underline cursor-pointer ml-1"
                      title="Duplicar habilidade"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteFeature(selectedFeature.id)}
                      className="inline-flex items-center gap-1 font-serif italic text-xs text-[#7a1818] hover:underline cursor-pointer"
                      title="Excluir habilidade"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </FolioBalloon>
          </div>
        )}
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
