import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Dices, Plus, Shield, Trash2, TrendingUp, X } from 'lucide-react';
import type {
  AbilityName,
  AcFormulaType,
  CharacterClassEntry,
  CharacterSheet,
  SkillDefinition,
  StructuredFeature,
} from '../../types/dnd';
import {
  DEFAULT_SKILLS_DEF,
  createEmptySpellSlots,
} from '../../constants/defaultSheet';
import {
  reconcileAutoFeatures,
  SRD_ARMORS,
  SRD_BACKGROUNDS,
  SRD_CLASSES,
  SRD_ORIGIN_FEATS,
  SRD_SPECIES,
  SRD_WEAPONS,
  XP_BY_LEVEL,
  findSrdClassByName,
  findSrdSpeciesByName,
  isThirdCasterSubclass,
} from '../../constants/srd2024Data';
import {
  buildMulticlassHitDicePools,
  buildMulticlassSpellSlots,
  buildSpellSlotsByProgression,
  buildSpellSlotsForClassAndLevel,
  calcAbilityModifier,
  calcAutoBaseAC,
  calcClassSpeedBonusMeters,
  calcMulticlassMaxHp,
  calcPointBuySpent,
  calcProficiencyBonus,
  formatClassSummary,
  formatModifier,
  rollFourD6DropLowest,
  rollMulticlassHpDice,
  type RolledHpLevelEntry,
} from '../../utils/dndRules';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { InkNumberInput } from '../common/InkNumberInput';
import { FolioHeader, WaxSealToggle } from '../common/ManuscriptControls';

interface QuickBuilderModalProps {
  isOpen: boolean;
  sheet: CharacterSheet;
  onClose: () => void;
  onApply: (updater: (prev: CharacterSheet) => CharacterSheet, summaryMsg: string) => void;
}

type AbilityMethod = 'standard' | 'point-buy' | 'roll' | 'manual';
type OriginBonusPattern = '2-1' | '1-1-1';
type CustomCasterType = 'none' | 'full' | 'half' | 'pact' | 'third';
type HpMode = 'average' | 'roll' | 'manual';
type SpellAbilityKey = 'INT' | 'SAB' | 'CAR';

function toSpellAbility(ab?: AbilityName): SpellAbilityKey {
  return ab === 'INT' || ab === 'SAB' || ab === 'CAR' ? ab : 'INT';
}

interface ExtraClassDraft {
  id: string;
  classId: string; // SRD id or 'custom'
  customName: string;
  level: number;
  subclass: string;
  customSubclassMode: boolean;
  hitDie: 6 | 8 | 10 | 12;
  casterType: CustomCasterType;
  spellAbility: SpellAbilityKey;
}

const ABILITY_ORDER: AbilityName[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const STANDARD_VALUES = [15, 14, 13, 12, 10, 8];

function getDefaultOriginPick(
  allowed: [AbilityName, AbilityName, AbilityName],
  primary: AbilityName[]
): { plusTwo: AbilityName; plusOne: AbilityName } {
  const sorted = [...allowed].sort((a, b) => {
    const aIdx = primary.indexOf(a);
    const bIdx = primary.indexOf(b);
    const scoreA = aIdx === -1 ? 99 : aIdx;
    const scoreB = bIdx === -1 ? 99 : bIdx;
    return scoreA - scoreB;
  });
  return {
    plusTwo: sorted[0],
    plusOne:
      sorted[1] !== sorted[0]
        ? sorted[1]
        : allowed.find((x) => x !== sorted[0]) || allowed[1],
  };
}

function mapScoresByPriority(
  sortedHighToLow: number[],
  priorityRef: Record<AbilityName, number>
): Record<AbilityName, number> {
  const rankedAbilities = [...ABILITY_ORDER].sort((a, b) => priorityRef[b] - priorityRef[a]);
  const out = {} as Record<AbilityName, number>;
  rankedAbilities.forEach((ab, idx) => {
    out[ab] = sortedHighToLow[idx] ?? 10;
  });
  return out;
}

const BuilderBalloon: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <section className="relative bg-[#e8d5b3]/35 px-4 py-3">
    <RightPageBaroqueFrame cornerSize={16} insetPx={2} />
    <div className="relative z-10 space-y-2.5">
      <div className="border-b border-[var(--ink-border-soft)] pb-1">
        <span className="font-serif italic text-xs font-bold tracking-wide text-[var(--ink-accent)]">
          {title}
        </span>
      </div>
      {children}
    </div>
  </section>
);

export const QuickBuilderModal: React.FC<QuickBuilderModalProps> = ({
  isOpen,
  sheet,
  onClose,
  onApply,
}) => {
  const primaryExistingEntry = sheet.profile.classes?.[0];
  const primaryExistingClassName =
    primaryExistingEntry?.className || sheet.profile.characterClass;
  const primaryExistingSubclass =
    primaryExistingEntry?.subclass ?? sheet.profile.subclass;
  const matchedExistingClass = findSrdClassByName(primaryExistingClassName);
  const matchedExistingSpecies = findSrdSpeciesByName(sheet.profile.race);
  const matchedExistingBg = SRD_BACKGROUNDS.find(
    (b) => b.name.toLowerCase() === (sheet.profile.background || '').trim().toLowerCase()
  );

  // Classe principal (SRD ou Personalizada)
  const [classId, setClassId] = useState<string>(
    matchedExistingClass?.id || (primaryExistingClassName ? 'custom' : SRD_CLASSES[7].id)
  );
  const [customClassName, setCustomClassName] = useState<string>(
    !matchedExistingClass && primaryExistingClassName ? primaryExistingClassName : ''
  );
  const [customHitDie, setCustomHitDie] = useState<6 | 8 | 10 | 12>(
    primaryExistingEntry?.hitDie || (sheet.hitDice?.die as 6 | 8 | 10 | 12) || 8
  );
  const [customAcFormula, setCustomAcFormula] = useState<AcFormulaType>(
    sheet.acFormula && sheet.acFormula !== 'custom' ? sheet.acFormula : 'unarmored'
  );
  const [customShield, setCustomShield] = useState<boolean>(Boolean(sheet.shieldEquipped));
  const [customCasterType, setCustomCasterType] = useState<CustomCasterType>(
    primaryExistingEntry?.casterType || 'none'
  );
  const [customSpellAbility, setCustomSpellAbility] = useState<'INT' | 'SAB' | 'CAR'>(
    primaryExistingEntry?.spellcastingAbility ||
      (sheet.spellcastingAbility === 'INT' ||
      sheet.spellcastingAbility === 'SAB' ||
      sheet.spellcastingAbility === 'CAR'
        ? sheet.spellcastingAbility
        : 'INT')
  );
  const [customSavingThrows, setCustomSavingThrows] = useState<AbilityName[]>(() => {
    const existing = ABILITY_ORDER.filter((ab) => sheet.savingThrows?.[ab]?.proficient);
    return existing.length === 2 ? existing : ['FOR', 'CON'];
  });
  const [customSkillCount, setCustomSkillCount] = useState<number>(2);
  const [subclassText, setSubclassText] = useState<string>(
    primaryExistingSubclass ||
      ((primaryExistingEntry?.level ?? sheet.profile.level ?? 1) >= 3
        ? matchedExistingClass?.srdSubclass || SRD_CLASSES[7].srdSubclass
        : '')
  );
  const [customSubclassMode, setCustomSubclassMode] = useState<boolean>(
    Boolean(
      primaryExistingSubclass &&
        (!matchedExistingClass || !matchedExistingClass.subclasses.includes(primaryExistingSubclass))
    )
  );
  const [level, setLevel] = useState<number>(
    Math.max(1, primaryExistingEntry?.level || sheet.profile.level || 1)
  );

  // Multiclasses adicionais (opcional)
  const [extraClasses, setExtraClasses] = useState<ExtraClassDraft[]>(() => {
    const extras = sheet.profile.classes?.slice(1) || [];
    return extras.map((entry, idx) => {
      const matched = findSrdClassByName(entry.className);
      return {
        id: entry.id || `mc_${idx}_${Date.now()}`,
        classId: matched?.id || 'custom',
        customName: matched ? '' : entry.className,
        level: Math.max(1, entry.level || 1),
        subclass: entry.subclass || '',
        customSubclassMode: Boolean(
          entry.subclass && (!matched || !matched.subclasses.includes(entry.subclass))
        ),
        hitDie: entry.hitDie || matched?.hitDie || 8,
        casterType: entry.casterType || matched?.casterType || 'none',
        spellAbility: toSpellAbility(entry.spellcastingAbility || matched?.spellcastingAbility),
      };
    });
  });

  // Modo de PV (Média, Rolar DV ou Manual)
  const [hpMode, setHpMode] = useState<HpMode>('average');
  const [rolledHpEntries, setRolledHpEntries] = useState<RolledHpLevelEntry[]>([]);
  const [manualHpValue, setManualHpValue] = useState<number>(Math.max(1, sheet.hpMax || 10));

  // Espécie (SRD ou Personalizada)
  const [speciesId, setSpeciesId] = useState<string>(
    matchedExistingSpecies?.id || (sheet.profile.race ? 'custom' : 'humano')
  );
  const [customSpecies, setCustomSpecies] = useState<string>(
    !matchedExistingSpecies && sheet.profile.race ? sheet.profile.race : ''
  );
  const [customSpeciesSize, setCustomSpeciesSize] = useState<'Pequeno' | 'Médio' | 'Grande'>('Médio');
  const [customSpeciesSpeed, setCustomSpeciesSpeed] = useState<number>(() => {
    const m = (sheet.speed || '').replace(',', '.').match(/[\d.]+/);
    return m ? Number(m[0]) || 9 : 9;
  });
  const [customSpeciesHpBoost, setCustomSpeciesHpBoost] = useState<boolean>(false);
  const [customSpeciesTraitName, setCustomSpeciesTraitName] = useState<string>('');
  const [customSpeciesTraitNote, setCustomSpeciesTraitNote] = useState<string>('');

  // Antecedente & Bônus de Origem (SRD ou Personalizado)
  const [backgroundId, setBackgroundId] = useState<string>(
    matchedExistingBg?.id || (sheet.profile.background ? 'custom' : 'soldado')
  );
  const [customBackground, setCustomBackground] = useState<string>(
    !matchedExistingBg && sheet.profile.background ? sheet.profile.background : ''
  );
  const [customBgSkills, setCustomBgSkills] = useState<string[]>([]);
  const [customOneEachAbilities, setCustomOneEachAbilities] = useState<AbilityName[]>([
    'FOR',
    'DES',
    'CON',
  ]);

  const selectedClass = useMemo(
    () => SRD_CLASSES.find((c) => c.id === classId) || SRD_CLASSES[7],
    [classId]
  );
  const selectedSpecies = useMemo(
    () => SRD_SPECIES.find((s) => s.id === speciesId) || SRD_SPECIES[0],
    [speciesId]
  );
  const selectedBg = useMemo(
    () => SRD_BACKGROUNDS.find((b) => b.id === backgroundId) || SRD_BACKGROUNDS[0],
    [backgroundId]
  );

  const isCustomClass = classId === 'custom';
  const effectiveClassName = isCustomClass
    ? customClassName.trim() || 'Aventureiro'
    : selectedClass.name;
  const effectiveHitDie: 6 | 8 | 10 | 12 = isCustomClass ? customHitDie : selectedClass.hitDie;
  const effectiveAcFormula: AcFormulaType = isCustomClass
    ? customAcFormula
    : selectedClass.defaultAcFormula;
  const effectiveShield = isCustomClass ? customShield : selectedClass.defaultShield;
  const effectiveSkillCount = isCustomClass ? customSkillCount : selectedClass.skillCount;
  const effectiveBgSkills = backgroundId === 'custom' ? customBgSkills : selectedBg.skills;

  const knownFeatNames = useMemo(
    () => [...SRD_ORIGIN_FEATS.map((f) => f.name), 'Vigoroso'],
    []
  );
  const [originFeat, setOriginFeat] = useState<string>(
    sheet.profile.originFeat || selectedBg.originFeat
  );
  const [customOriginFeatMode, setCustomOriginFeatMode] = useState<boolean>(
    Boolean(sheet.profile.originFeat && !knownFeatNames.includes(sheet.profile.originFeat))
  );
  const [customOriginFeatNote, setCustomOriginFeatNote] = useState<string>('');
  const [originPattern, setOriginPattern] = useState<OriginBonusPattern>('2-1');
  const defaultOrigin = useMemo(
    () => getDefaultOriginPick(selectedBg.allowedAbilities, selectedClass.primaryAbilities),
    [selectedBg, selectedClass]
  );
  const [plusTwoAbility, setPlusTwoAbility] = useState<AbilityName>(defaultOrigin.plusTwo);
  const [plusOneAbility, setPlusOneAbility] = useState<AbilityName>(defaultOrigin.plusOne);

  // Atributos
  const [abilityMethod, setAbilityMethod] = useState<AbilityMethod>('standard');
  const [baseScores, setBaseScores] = useState<Record<AbilityName, number>>({
    ...selectedClass.standardArrayMap,
  });
  const [swapSourceAbility, setSwapSourceAbility] = useState<AbilityName | null>(null);

  // Perícias da Classe
  const [selectedClassSkills, setSelectedClassSkills] = useState<string[]>(() =>
    (selectedClass.skillChoices === 'any'
      ? ['persuasao', 'atuacao', 'intuicao']
      : selectedClass.skillChoices
    )
      .filter((s) => !effectiveBgSkills.includes(s))
      .slice(0, effectiveSkillCount)
  );
  const [unlockAllSkills, setUnlockAllSkills] = useState<boolean>(false);

  // Equipamento & Opções Finais
  const [applyHpAndHitDice, setApplyHpAndHitDice] = useState<boolean>(true);
  const [applyAcSpeedAndSlots, setApplyAcSpeedAndSlots] = useState<boolean>(true);
  const [addStartingGear, setAddStartingGear] = useState<boolean>(sheet.inventory.length === 0);
  const [customArmorName, setCustomArmorName] = useState<string>('');
  const [customWeaponName, setCustomWeaponName] = useState<string>('Espada Longa');
  const [extraHpPerLevelBoost, setExtraHpPerLevelBoost] = useState<boolean>(
    Boolean(sheet.profile.originFeat?.toLowerCase().includes('vigoroso'))
  );
  const [thirdCasterEnabled, setThirdCasterEnabled] = useState<boolean>(false);

  const handleClassSelect = (nextId: string) => {
    setClassId(nextId);
    setSwapSourceAbility(null);
    if (nextId === 'custom') {
      setCustomSubclassMode(true);
      setUnlockAllSkills(true);
      return;
    }
    const nextClass = SRD_CLASSES.find((c) => c.id === nextId) || SRD_CLASSES[0];
    setSubclassText(nextClass.srdSubclass);
    setCustomSubclassMode(false);
    setUnlockAllSkills(false);
    if (nextClass.casterType !== 'none') {
      setThirdCasterEnabled(false);
    }

    const pick = getDefaultOriginPick(selectedBg.allowedAbilities, nextClass.primaryAbilities);
    setPlusTwoAbility(pick.plusTwo);
    setPlusOneAbility(pick.plusOne);

    if (abilityMethod === 'standard') {
      setBaseScores({ ...nextClass.standardArrayMap });
    } else if (abilityMethod === 'roll') {
      const curVals = Object.values(baseScores).sort((a, b) => b - a);
      setBaseScores(mapScoresByPriority(curVals, nextClass.standardArrayMap));
    }

    const pool =
      nextClass.skillChoices === 'any'
        ? DEFAULT_SKILLS_DEF.map((d) => d.id)
        : nextClass.skillChoices;
    setSelectedClassSkills(
      pool.filter((id) => !effectiveBgSkills.includes(id)).slice(0, nextClass.skillCount)
    );
  };

  const handleBackgroundSelect = (nextBgId: string) => {
    setBackgroundId(nextBgId);
    if (nextBgId === 'custom') return;
    const nextBg = SRD_BACKGROUNDS.find((b) => b.id === nextBgId);
    if (!nextBg) return;

    setOriginFeat(nextBg.originFeat);
    setCustomOriginFeatMode(false);
    const pick = getDefaultOriginPick(nextBg.allowedAbilities, selectedClass.primaryAbilities);
    setPlusTwoAbility(pick.plusTwo);
    setPlusOneAbility(pick.plusOne);

    const pool =
      isCustomClass || selectedClass.skillChoices === 'any'
        ? DEFAULT_SKILLS_DEF.map((d) => d.id)
        : selectedClass.skillChoices;
    setSelectedClassSkills(
      pool.filter((id) => !nextBg.skills.includes(id)).slice(0, effectiveSkillCount)
    );
  };

  const handleMethodSwitch = (method: AbilityMethod) => {
    setAbilityMethod(method);
    setSwapSourceAbility(null);
    if (method === 'standard') {
      setBaseScores({ ...selectedClass.standardArrayMap });
    } else if (method === 'point-buy') {
      setBaseScores({ FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 });
    } else if (method === 'roll') {
      const rolled = rollFourD6DropLowest();
      setBaseScores(mapScoresByPriority(rolled, selectedClass.standardArrayMap));
    }
  };

  const handleAssignStandardScore = (targetAbility: AbilityName, nextVal: number) => {
    setBaseScores((prev) => {
      const curVal = prev[targetAbility];
      if (curVal === nextVal) return prev;
      const otherAb = ABILITY_ORDER.find(
        (ab) => ab !== targetAbility && prev[ab] === nextVal
      );
      if (!otherAb) {
        return { ...prev, [targetAbility]: nextVal };
      }
      return {
        ...prev,
        [targetAbility]: nextVal,
        [otherAb]: curVal,
      };
    });
  };

  const handleSwapAbilityClick = (ab: AbilityName) => {
    if (!swapSourceAbility) {
      setSwapSourceAbility(ab);
      return;
    }
    if (swapSourceAbility !== ab) {
      setBaseScores((prev) => ({
        ...prev,
        [swapSourceAbility]: prev[ab],
        [ab]: prev[swapSourceAbility],
      }));
    }
    setSwapSourceAbility(null);
  };

  const finalScores = useMemo(() => {
    const out = { ...baseScores };
    if (originPattern === '1-1-1') {
      const targets =
        backgroundId === 'custom' ? customOneEachAbilities : selectedBg.allowedAbilities;
      targets.forEach((ab) => {
        out[ab] = Math.min(20, (out[ab] || 10) + 1);
      });
    } else {
      out[plusTwoAbility] = Math.min(20, (out[plusTwoAbility] || 10) + 2);
      if (plusOneAbility !== plusTwoAbility) {
        out[plusOneAbility] = Math.min(20, (out[plusOneAbility] || 10) + 1);
      }
    }
    return out;
  }, [
    baseScores,
    backgroundId,
    originPattern,
    selectedBg,
    customOneEachAbilities,
    plusTwoAbility,
    plusOneAbility,
  ]);

  const pointBuyInfo = useMemo(() => calcPointBuySpent(baseScores), [baseScores]);

  const previewConMod = calcAbilityModifier(finalScores.CON);
  const previewTough = extraHpPerLevelBoost || originFeat.toLowerCase().includes('vigoroso');
  const previewDwarf =
    speciesId === 'anao' || (speciesId === 'custom' && customSpeciesHpBoost);

  const primaryCasterType: CustomCasterType = isCustomClass
    ? customCasterType
    : thirdCasterEnabled || isThirdCasterSubclass(selectedClass.name, subclassText)
      ? 'third'
      : selectedClass.casterType;

  const allClassEntries: CharacterClassEntry[] = useMemo(() => {
    const primaryEntry: CharacterClassEntry = {
      id: primaryExistingEntry?.id || 'cls_primary',
      className: effectiveClassName,
      subclass: subclassText.trim() || undefined,
      level,
      hitDie: effectiveHitDie,
      casterType: primaryCasterType,
      spellcastingAbility: isCustomClass
        ? customSpellAbility
        : primaryCasterType === 'third'
          ? 'INT'
          : toSpellAbility(selectedClass.spellcastingAbility),
    };

    const extras: CharacterClassEntry[] = extraClasses.map((ec) => {
      const srd = SRD_CLASSES.find((c) => c.id === ec.classId);
      const isEcCustom = ec.classId === 'custom' || !srd;
      const ecName = isEcCustom ? ec.customName.trim() || 'Classe Extra' : srd.name;
      const ecCaster: CustomCasterType = isEcCustom
        ? ec.casterType
        : isThirdCasterSubclass(srd.name, ec.subclass)
          ? 'third'
          : srd.casterType;
      return {
        id: ec.id,
        className: ecName,
        subclass: ec.subclass.trim() || undefined,
        level: ec.level,
        hitDie: isEcCustom ? ec.hitDie : srd.hitDie,
        casterType: ecCaster,
        spellcastingAbility: isEcCustom
          ? ec.spellAbility
          : ecCaster === 'third'
            ? 'INT'
            : toSpellAbility(srd.spellcastingAbility),
      };
    });

    return [primaryEntry, ...extras];
  }, [
    primaryExistingEntry?.id,
    effectiveClassName,
    subclassText,
    level,
    effectiveHitDie,
    primaryCasterType,
    isCustomClass,
    customSpellAbility,
    selectedClass.spellcastingAbility,
    extraClasses,
  ]);

  const totalLevel = useMemo(
    () => Math.min(20, allClassEntries.reduce((sum, c) => sum + c.level, 0)),
    [allClassEntries]
  );

  const previewDraconic = allClassEntries.some(
    (c) =>
      c.className.toLowerCase().includes('feiticeiro') &&
      c.level >= 3 &&
      (c.subclass || '').toLowerCase().includes('dracôn')
  );

  const averageMaxHp = useMemo(
    () =>
      calcMulticlassMaxHp(allClassEntries, previewConMod, {
        toughFeat: previewTough,
        dwarfToughness: previewDwarf,
      }),
    [allClassEntries, previewConMod, previewTough, previewDwarf]
  );

  const rolledMaxHp = useMemo(() => {
    if (rolledHpEntries.length !== totalLevel) return averageMaxHp;
    const baseRollSum = rolledHpEntries.reduce(
      (sum, entry) => sum + Math.max(1, entry.rolled + previewConMod),
      0
    );
    const toughBonus = previewTough ? totalLevel * 2 : 0;
    const dwarfBonus = previewDwarf ? totalLevel : 0;
    const draconicBonus = allClassEntries.reduce((sum, c) => {
      const isDrac =
        c.className.toLowerCase().includes('feiticeiro') &&
        c.level >= 3 &&
        (c.subclass || '').toLowerCase().includes('dracôn');
      return sum + (isDrac ? c.level : 0);
    }, 0);
    return Math.max(1, baseRollSum + toughBonus + dwarfBonus + draconicBonus);
  }, [rolledHpEntries, totalLevel, averageMaxHp, previewConMod, previewTough, previewDwarf, allClassEntries]);

  const previewMaxHp =
    hpMode === 'manual'
      ? Math.max(1, manualHpValue || 1)
      : hpMode === 'roll'
        ? rolledMaxHp
        : averageMaxHp;

  const previewHitDicePools = useMemo(
    () => buildMulticlassHitDicePools(allClassEntries),
    [allClassEntries]
  );

  const previewHitDiceLabel = useMemo(
    () => previewHitDicePools.map((p) => `${p.total}d${p.die}`).join(' + '),
    [previewHitDicePools]
  );

  const handleSelectHpMode = (nextMode: HpMode) => {
    setHpMode(nextMode);
    if (nextMode === 'roll') {
      setRolledHpEntries(rollMulticlassHpDice(allClassEntries));
    } else if (nextMode === 'manual') {
      setManualHpValue(previewMaxHp);
    }
  };

  const handleRerollHp = () => {
    setHpMode('roll');
    setRolledHpEntries(rollMulticlassHpDice(allClassEntries));
  };

  const handleAddExtraClass = () => {
    if (totalLevel >= 20 || extraClasses.length >= 3) return;
    const usedNames = new Set(allClassEntries.map((c) => c.className.toLowerCase()));
    const suggested =
      SRD_CLASSES.find((c) => !usedNames.has(c.name.toLowerCase())) || SRD_CLASSES[2];
    setExtraClasses((prev) => [
      ...prev,
      {
        id: `mc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        classId: suggested.id,
        customName: '',
        level: 1,
        subclass: '',
        customSubclassMode: false,
        hitDie: suggested.hitDie,
        casterType: suggested.casterType,
        spellAbility: toSpellAbility(suggested.spellcastingAbility),
      },
    ]);
  };

  const handleUpdateExtraClass = (id: string, patch: Partial<ExtraClassDraft>) => {
    setExtraClasses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleRemoveExtraClass = (id: string) => {
    setExtraClasses((prev) => prev.filter((c) => c.id !== id));
  };

  const resolvedAcFormula = previewDraconic ? 'draconic' : effectiveAcFormula;
  const previewArmorObj = isCustomClass
    ? SRD_ARMORS.find((a) => a.name === customArmorName)
    : selectedClass.defaultArmorName
      ? SRD_ARMORS.find((a) => a.name === selectedClass.defaultArmorName)
      : undefined;

  const previewAc = useMemo(() => {
    const mockAbilities = {} as CharacterSheet['abilities'];
    ABILITY_ORDER.forEach((ab) => {
      mockAbilities[ab] = { name: ab, label: ab, value: finalScores[ab] };
    });
    return calcAutoBaseAC(mockAbilities, resolvedAcFormula, {
      shieldEquipped: effectiveShield,
      armorBaseAc: previewArmorObj?.baseAc,
    });
  }, [finalScores, resolvedAcFormula, effectiveShield, previewArmorObj]);

  const previewClassSpeedBonus = useMemo(
    () =>
      calcClassSpeedBonusMeters({
        profile: { characterClass: effectiveClassName, level },
        acFormula: resolvedAcFormula,
        shieldEquipped: effectiveShield,
      } as CharacterSheet),
    [effectiveClassName, level, resolvedAcFormula, effectiveShield]
  );

  const previewSpeedLabel = useMemo(() => {
    const baseMeters = speciesId === 'custom' ? Math.max(1.5, customSpeciesSpeed || 9) : selectedSpecies.speedMeters;
    const total = baseMeters + previewClassSpeedBonus;
    const formatted = Number.isInteger(total) ? `${total} m` : `${total.toFixed(1).replace('.', ',')} m`;
    return previewClassSpeedBonus > 0 ? `${formatted} (+${previewClassSpeedBonus} m)` : formatted;
  }, [speciesId, customSpeciesSpeed, selectedSpecies.speedMeters, previewClassSpeedBonus]);

  const previewMulticlassSlots = useMemo(
    () => buildMulticlassSpellSlots(allClassEntries),
    [allClassEntries]
  );
  const firstCasterEntry = allClassEntries.find((c) => c.casterType && c.casterType !== 'none');
  const previewCasterType: CustomCasterType = firstCasterEntry?.casterType || 'none';

  const toggleClassSkill = (skillId: string) => {
    if (effectiveBgSkills.includes(skillId)) return;
    setSelectedClassSkills((prev) => {
      if (prev.includes(skillId)) {
        return prev.filter((id) => id !== skillId);
      }
      if (unlockAllSkills) return [...prev, skillId];
      if (prev.length >= effectiveSkillCount) {
        return [...prev.slice(1), skillId];
      }
      return [...prev, skillId];
    });
  };

  const toggleCustomBgSkill = (skillId: string) => {
    setCustomBgSkills((prev) => {
      if (prev.includes(skillId)) return prev.filter((id) => id !== skillId);
      if (prev.length >= 2) return [prev[1], skillId];
      return [...prev, skillId];
    });
  };

  const toggleCustomSavingThrow = (ab: AbilityName) => {
    setCustomSavingThrows((prev) => {
      if (prev.includes(ab)) {
        return prev.length > 1 ? prev.filter((a) => a !== ab) : prev;
      }
      if (prev.length >= 2) return [prev[1], ab];
      return [...prev, ab];
    });
  };

  const toggleOneEachAbility = (ab: AbilityName) => {
    setCustomOneEachAbilities((prev) => {
      if (prev.includes(ab)) {
        return prev.length > 1 ? prev.filter((a) => a !== ab) : prev;
      }
      if (prev.length >= 3) return [prev[1], prev[2], ab];
      return [...prev, ab];
    });
  };

  const handleQuickLevelUp = () => {
    const curLevel = Math.max(1, sheet.profile.level || 1);
    if (curLevel >= 20) return;
    const nextLevel = curLevel + 1;
    const existingClasses = sheet.profile.classes;
    const primaryClassName = existingClasses?.[0]?.className || sheet.profile.characterClass;
    const primarySubclass = existingClasses?.[0]?.subclass ?? sheet.profile.subclass;
    const srdClass = findSrdClassByName(primaryClassName);
    const activeDie: 6 | 8 | 10 | 12 =
      existingClasses?.[0]?.hitDie || srdClass?.hitDie || (sheet.hitDice?.die as 6 | 8 | 10 | 12) || 8;
    const fixedGain = srdClass?.fixedHpGain ?? (activeDie / 2 + 1);
    const nextPrimaryLevel = (existingClasses?.[0]?.level || curLevel) + 1;
    const nextSubclass =
      nextPrimaryLevel >= 3 ? primarySubclass || srdClass?.srdSubclass : primarySubclass;
    const isDraconicUnlock =
      srdClass?.id === 'feiticeiro' &&
      nextPrimaryLevel >= 3 &&
      (nextSubclass || '').toLowerCase().includes('dracôn');
    const conMod = calcAbilityModifier(
      sheet.abilities.CON?.value ?? 10,
      sheet.abilities.CON?.overrideModifier
    );
    const extraPerLevel =
      (sheet.profile.originFeat?.toLowerCase().includes('vigoroso') ? 2 : 0) +
      (sheet.profile.race?.toLowerCase().includes('anão') ? 1 : 0) +
      (isDraconicUnlock ? (nextPrimaryLevel === 3 ? 3 : 1) : 0);

    const hpGain = Math.max(1, fixedGain + conMod) + extraPerLevel;

    const updatedClasses: CharacterClassEntry[] | undefined =
      existingClasses && existingClasses.length > 0
        ? existingClasses.map((c, idx) =>
            idx === 0 ? { ...c, level: nextPrimaryLevel, subclass: nextSubclass } : c
          )
        : undefined;

    const nextSlots =
      updatedClasses && updatedClasses.length > 1
        ? buildMulticlassSpellSlots(updatedClasses)
        : srdClass
          ? buildSpellSlotsForClassAndLevel(srdClass.name, nextLevel, nextSubclass)
          : buildSpellSlotsByProgression(customCasterType, nextLevel);

    const nextPools =
      updatedClasses && updatedClasses.length > 1
        ? buildMulticlassHitDicePools(updatedClasses).map((pool) => {
            const oldPool = sheet.hitDicePools?.find((p) => p.die === pool.die);
            return { ...pool, used: Math.min(pool.total, oldPool?.used || 0) };
          })
        : undefined;

    onApply(
      (prev) => {
        const mergedSlots = nextSlots ? { ...nextSlots } : { ...prev.spellSlots };
        if (nextSlots) {
          for (let c = 1; c <= 9; c++) {
            mergedSlots[c] = {
              ...nextSlots[c],
              used: Math.min(nextSlots[c].total, prev.spellSlots[c]?.used || 0),
            };
          }
        }
        const curHd = prev.hitDice || { total: curLevel, used: 0, die: activeDie };
        const nextAcFormula =
          isDraconicUnlock && (!prev.acFormula || prev.acFormula === 'unarmored')
            ? 'draconic'
            : prev.acFormula;
        const nextAcBase =
          nextAcFormula === 'draconic'
            ? calcAutoBaseAC(prev.abilities, 'draconic', { shieldEquipped: prev.shieldEquipped })
            : prev.acBase;
        const nextIsThirdCaster =
          srdClass && nextPrimaryLevel >= 3 && isThirdCasterSubclass(srdClass.name, nextSubclass);

        return reconcileAutoFeatures({
          ...prev,
          dismissedAutoFeatureIds: [],
          profile: {
            ...prev.profile,
            characterClass: updatedClasses
              ? formatClassSummary(updatedClasses)
              : prev.profile.characterClass || effectiveClassName,
            subclass:
              updatedClasses && updatedClasses.length > 1
                ? updatedClasses.map((c) => c.subclass).filter(Boolean).join(' / ') || undefined
                : nextSubclass,
            classes: updatedClasses,
            level: nextLevel,
            xp: Math.max(prev.profile.xp || 0, XP_BY_LEVEL[nextLevel] || 0),
          },
          acFormula: nextAcFormula,
          acBase: nextAcBase,
          spellcastingAbility:
            nextIsThirdCaster && !prev.spellcastingAbility
              ? 'INT'
              : prev.spellcastingAbility,
          hpMax: (prev.hpMax || 0) + hpGain,
          hpCurrent: (prev.hpCurrent || 0) + hpGain,
          hitDice: nextPools
            ? { ...nextPools[0] }
            : {
                total: nextLevel,
                used: curHd.used,
                die: activeDie,
              },
          hitDicePools: nextPools,
          spellSlots: mergedSlots,
        });
      },
      `Nível ${nextLevel} aplicado (+${hpGain} PV máximos)!`
    );
    onClose();
  };

  const handleApplyFullBuild = () => {
    if (abilityMethod === 'point-buy' && !pointBuyInfo.valid) return;

    const speciesName =
      speciesId === 'custom'
        ? customSpecies.trim() || 'Personalizada'
        : selectedSpecies.name;
    const bgName =
      backgroundId === 'custom'
        ? customBackground.trim() || 'Personalizado'
        : selectedBg.name;
    const resolvedSubclass = subclassText.trim() || undefined;
    const classDisplayName = formatClassSummary(allClassEntries);
    const subclassSummary =
      allClassEntries.length > 1
        ? allClassEntries
            .map((c) => c.subclass)
            .filter(Boolean)
            .join(' / ') || undefined
        : resolvedSubclass;

    const nextSlots = previewMulticlassSlots;
    const profSet = new Set([...effectiveBgSkills, ...selectedClassSkills]);

    onApply(
      (prev) => {
        const nextAbilities = { ...prev.abilities };
        ABILITY_ORDER.forEach((ab) => {
          nextAbilities[ab] = {
            ...prev.abilities[ab],
            value: finalScores[ab],
            overrideModifier: undefined,
          };
        });

        const nextSaves = {
          FOR: { proficient: false },
          DES: { proficient: false },
          CON: { proficient: false },
          INT: { proficient: false },
          SAB: { proficient: false },
          CAR: { proficient: false },
        };
        const chosenSaves = isCustomClass ? customSavingThrows : selectedClass.savingThrows;
        chosenSaves.forEach((st) => {
          nextSaves[st] = { proficient: true };
        });

        const nextSkills: SkillDefinition[] = prev.skills.map((sk) => ({
          ...sk,
          proficiency: profSet.has(sk.id) ? 'proficient' : 'none',
        }));

        const nextInventory = [...prev.inventory];
        if (addStartingGear) {
          if (previewArmorObj) {
            nextInventory.push({
              id: `item_${Date.now()}_armor`,
              name: previewArmorObj.name,
              quantity: 1,
              equipped: true,
              weight: previewArmorObj.weight,
              category: 'Armadura',
              armorBaseAc: previewArmorObj.baseAc,
              armorCategory: previewArmorObj.category,
              armorMinStr: previewArmorObj.minStr,
              description: `CA ${previewArmorObj.baseAc} (${previewArmorObj.category})`,
            });
          }
          if (effectiveShield) {
            const shieldObj = SRD_ARMORS.find((a) => a.category === 'shield');
            if (shieldObj) {
              nextInventory.push({
                id: `item_${Date.now()}_shield`,
                name: shieldObj.name,
                quantity: 1,
                equipped: true,
                weight: shieldObj.weight,
                category: 'Escudo',
                armorBaseAc: 2,
                armorCategory: 'shield',
                description: '+2 na Classe de Armadura',
              });
            }
          }
          const weaponNames = isCustomClass
            ? customWeaponName
              ? [customWeaponName]
              : []
            : selectedClass.startingWeapons;
          weaponNames.forEach((wName, wIdx) => {
            const wObj = SRD_WEAPONS.find((w) => w.name === wName);
            if (wObj) {
              nextInventory.push({
                id: `item_${Date.now()}_wpn_${wIdx}`,
                name: wObj.name,
                quantity: 1,
                equipped: wIdx === 0,
                weight: wObj.weight,
                category: 'Arma',
                weaponDamage: wObj.damage,
                weaponMastery: wObj.mastery,
                description: `${wObj.damage} · ${wObj.properties} · Maestria: ${wObj.mastery}`,
              });
            }
          });
        }

        const speedLabel =
          speciesId === 'custom'
            ? `${Number.isInteger(customSpeciesSpeed) ? customSpeciesSpeed : customSpeciesSpeed.toString().replace('.', ',')} m`
            : selectedSpecies.speedLabel;

        // Se o jogador inscreveu um traço de espécie personalizado ou talento livre com descrição, registra como habilidade editável na categoria certa
        const extraManualFeatures: StructuredFeature[] = [...(prev.features || [])];
        if (speciesId === 'custom' && customSpeciesTraitName.trim()) {
          const exists = extraManualFeatures.some(
            (f) => f.name.toLowerCase() === customSpeciesTraitName.trim().toLowerCase()
          );
          if (!exists) {
            extraManualFeatures.push({
              id: `feat_sp_${Date.now()}`,
              category: 'species',
              name: customSpeciesTraitName.trim(),
              source: speciesName,
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: customSpeciesHpBoost ? level : 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description:
                customSpeciesTraitNote.trim() ||
                `Tamanho ${customSpeciesSize} · Deslocamento ${speedLabel}.`,
            });
          }
        }
        if (
          originFeat.trim() &&
          customOriginFeatMode &&
          !['vigoroso', 'alerta', 'atacante selvagem', 'habilidoso', 'iniciado em magia'].some((k) =>
            originFeat.toLowerCase().includes(k)
          )
        ) {
          const exists = extraManualFeatures.some(
            (f) => f.name.toLowerCase() === originFeat.trim().toLowerCase()
          );
          if (!exists) {
            extraManualFeatures.push({
              id: `feat_org_${Date.now()}`,
              category: 'feat',
              name: originFeat.trim(),
              source: 'Talento',
              actionType: 'passive',
              effectType: 'resource',
              diceCount: 0,
              diceSides: 0,
              abilityMod: 'none',
              flatBonus: extraHpPerLevelBoost ? level * 2 : 0,
              maxUses: 0,
              currentUses: 0,
              recharge: 'none',
              description: customOriginFeatNote.trim() || 'Talento personalizado.',
            });
          }
        }

        return reconcileAutoFeatures({
          ...prev,
          dismissedAutoFeatureIds: [],
          features: extraManualFeatures,
          profile: {
            ...prev.profile,
            characterClass: classDisplayName,
            subclass: subclassSummary,
            classes: allClassEntries,
            race: speciesName,
            level: totalLevel,
            xp:
              prev.profile.xp && prev.profile.xp > (XP_BY_LEVEL[totalLevel] || 0)
                ? prev.profile.xp
                : XP_BY_LEVEL[totalLevel] || 0,
            background: bgName,
            originFeat: originFeat.trim() || undefined,
            weaponMasteries:
              !isCustomClass && selectedClass.weaponMasteriesAtLv1 > 0
                ? selectedClass.startingWeapons.slice(0, selectedClass.weaponMasteriesAtLv1)
                : prev.profile.weaponMasteries,
          },
          abilities: nextAbilities,
          savingThrows: nextSaves,
          skills: nextSkills,
          hpMax: applyHpAndHitDice ? previewMaxHp : prev.hpMax,
          hpCurrent: applyHpAndHitDice ? previewMaxHp : prev.hpCurrent,
          hitDice: applyHpAndHitDice
            ? { ...previewHitDicePools[0] }
            : prev.hitDice,
          hitDicePools: applyHpAndHitDice
            ? previewHitDicePools.length > 1
              ? previewHitDicePools
              : undefined
            : prev.hitDicePools,
          speed: applyAcSpeedAndSlots ? speedLabel : prev.speed,
          acBase: applyAcSpeedAndSlots ? previewAc : prev.acBase,
          acFormula: applyAcSpeedAndSlots ? resolvedAcFormula : prev.acFormula,
          shieldEquipped: applyAcSpeedAndSlots ? effectiveShield : prev.shieldEquipped,
          heavyArmorMinStr:
            applyAcSpeedAndSlots && previewArmorObj?.category === 'heavy'
              ? previewArmorObj.minStr
              : prev.heavyArmorMinStr,
          spellcastingAbility: firstCasterEntry?.spellcastingAbility || customSpellAbility,
          spellSlots: applyAcSpeedAndSlots
            ? nextSlots || createEmptySpellSlots()
            : prev.spellSlots,
          heroicInspiration:
            speciesId === 'humano' ? true : prev.heroicInspiration,
          inventory: nextInventory,
          currencies:
            addStartingGear && !isCustomClass && prev.currencies.po === 0
              ? {
                  ...prev.currencies,
                  po:
                    selectedClass.startingGoldPo +
                    (backgroundId === 'custom' ? 0 : selectedBg.startingGoldPo),
                }
              : prev.currencies,
        });
      },
      `${classDisplayName} (Nv ${totalLevel}) · ${speciesName} · ${bgName}`
    );
    onClose();
  };

  const skillPool =
    isCustomClass || unlockAllSkills || selectedClass.skillChoices === 'any'
      ? DEFAULT_SKILLS_DEF
      : DEFAULT_SKILLS_DEF.filter((d) => selectedClass.skillChoices.includes(d.id));

  const allowedOriginPool =
    backgroundId === 'custom' ? ABILITY_ORDER : selectedBg.allowedAbilities;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Criar ou Evoluir"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundImage: 'url(./textures/page-right-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto antique-scrollbar rounded-sm border-[3px] border-[var(--ink-border)] bg-[#e6d5b2] text-[#1c1209] shadow-[0_28px_80px_rgba(0,0,0,0.9)] p-5 sm:p-7"
          >
            <BaroqueCorner position="top-left" size={38} className="absolute top-1 left-1 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="top-right" size={38} className="absolute top-1 right-1 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="bottom-left" size={38} className="absolute bottom-1 left-1 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="bottom-right" size={38} className="absolute bottom-1 right-1 opacity-75 text-[var(--ink-border)]" />

            {/* Header */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 border-b border-[#3a2819]/35 pb-2.5 mb-3.5 ink-multiply">
              <div className="flex-1 min-w-[210px]">
                <FolioHeader title="Criar / Evoluir" />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {sheet.profile.level >= 1 && sheet.profile.level < 20 && (
                  <button
                    type="button"
                    onClick={handleQuickLevelUp}
                    className="flex items-center gap-1.5 border border-[var(--ink-accent)] bg-[var(--ink-accent)] px-3 py-1.5 font-serif text-xs font-bold text-[#f4ead2] hover:opacity-90 transition-all cursor-pointer"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Nível {sheet.profile.level + 1}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar"
                  className="p-1.5 text-[#5c462e] hover:text-[#181009] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative z-10 space-y-3 ink-multiply">
              {/* Balão 1: Classe, Nível, Subclasse & Multiclasse */}
              <BuilderBalloon
                title={
                  extraClasses.length > 0
                    ? `Classe & Multiclasse · Nível Total ${totalLevel} (Prof. ${formatModifier(calcProficiencyBonus(totalLevel))})`
                    : 'Classe & Nível'
                }
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                      {extraClasses.length > 0 ? 'Classe Inicial' : 'Classe'}
                    </label>
                    <select
                      aria-label="Selecionar Classe"
                      value={classId}
                      onChange={(e) => handleClassSelect(e.target.value)}
                      className="folio-select w-full font-serif text-sm font-semibold text-[#181009]"
                    >
                      {SRD_CLASSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (d{c.hitDie} · {c.savingThrows.join('/')})
                        </option>
                      ))}
                      <option value="custom">Outra (personalizada)...</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                      {extraClasses.length > 0
                        ? `Nível na classe`
                        : `Nível · Prof. ${formatModifier(calcProficiencyBonus(totalLevel))}`}
                    </label>
                    <select
                      aria-label="Selecionar Nível"
                      value={level}
                      onChange={(e) => setLevel(Number(e.target.value))}
                      className="folio-select w-full font-ink-num text-sm font-bold text-[#181009]"
                    >
                      {Array.from(
                        {
                          length: Math.max(
                            1,
                            20 - extraClasses.reduce((sum, c) => sum + c.level, 0)
                          ),
                        },
                        (_, i) => i + 1
                      ).map((lv) => (
                        <option key={lv} value={lv}>
                          Nível {lv}
                          {extraClasses.length === 0
                            ? ` (${(XP_BY_LEVEL[lv] || 0).toLocaleString('pt-BR')} XP)`
                            : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                      Subclasse {level < 3 ? <span className="font-normal opacity-75">(opcional)</span> : null}
                    </label>
                    {isCustomClass ? (
                      <input
                        type="text"
                        value={subclassText}
                        onChange={(e) => setSubclassText(e.target.value)}
                        placeholder="Nome da subclasse..."
                        className="w-full bg-transparent border-b-[1.4px] border-[#3a2819]/55 pb-1 pt-0.5 font-serif text-sm font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    ) : (
                      <div className="space-y-1">
                        <select
                          aria-label="Selecionar Subclasse"
                          value={
                            customSubclassMode
                              ? '__custom__'
                              : !subclassText
                                ? ''
                                : selectedClass.subclasses.includes(subclassText)
                                  ? subclassText
                                  : '__custom__'
                          }
                          onChange={(e) => {
                            if (e.target.value === '__custom__') {
                              setCustomSubclassMode(true);
                              setSubclassText('');
                            } else {
                              setCustomSubclassMode(false);
                              setSubclassText(e.target.value);
                            }
                          }}
                          className="folio-select w-full font-serif text-sm font-semibold text-[#181009]"
                        >
                          <option value="">Nenhuma {level < 3 ? '(padrão Nv 3)' : ''}</option>
                          {selectedClass.subclasses.map((sc) => (
                            <option key={sc} value={sc}>
                              {sc}
                            </option>
                          ))}
                          <option value="__custom__">Outra (personalizada)...</option>
                        </select>
                        {(customSubclassMode ||
                          (Boolean(subclassText) &&
                            !selectedClass.subclasses.includes(subclassText))) && (
                          <input
                            type="text"
                            value={subclassText}
                            onChange={(e) => setSubclassText(e.target.value)}
                            placeholder="Nome da subclasse..."
                            className="w-full bg-transparent border-b border-[#3a2819]/50 pb-0.5 font-serif text-xs text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {isCustomClass && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border-t border-[#3a2819]/25 pt-2.5 text-xs">
                    <div className="sm:col-span-3">
                      <label className="block font-serif italic text-[10.5px] text-[#5c462e]">
                        Nome da classe
                      </label>
                      <input
                        type="text"
                        value={customClassName}
                        onChange={(e) => setCustomClassName(e.target.value)}
                        placeholder="Ex: Artífice..."
                        className="w-full bg-transparent border-b border-[#3a2819]/55 pb-0.5 font-serif text-xs font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-serif italic text-[10.5px] text-[#5c462e]">
                        Dado de Vida
                      </label>
                      <select
                        aria-label="Dado de Vida da classe"
                        value={customHitDie}
                        onChange={(e) => setCustomHitDie(Number(e.target.value) as 6 | 8 | 10 | 12)}
                        className="folio-select w-full font-ink-num text-xs font-bold text-[#181009]"
                      >
                        <option value={6}>d6</option>
                        <option value={8}>d8</option>
                        <option value={10}>d10</option>
                        <option value={12}>d12</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block font-serif italic text-[10.5px] text-[#5c462e]">
                        Defesa Base (C.A.)
                      </label>
                      <select
                        aria-label="Fórmula de C.A. da classe"
                        value={customAcFormula}
                        onChange={(e) => setCustomAcFormula(e.target.value as AcFormulaType)}
                        className="folio-select w-full font-serif text-xs font-semibold text-[#181009]"
                      >
                        <option value="unarmored">Sem Armadura (10+DES)</option>
                        <option value="light">Armadura Leve</option>
                        <option value="medium">Armadura Média</option>
                        <option value="heavy">Armadura Pesada</option>
                        <option value="barbarian">Sem Armadura (+CON)</option>
                        <option value="monk">Sem Armadura (+SAB)</option>
                        <option value="draconic">Dracônica (+CAR)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-serif italic text-[10.5px] text-[#5c462e]">
                        Conjuração
                      </label>
                      <select
                        aria-label="Progressão mágica"
                        value={customCasterType}
                        onChange={(e) => setCustomCasterType(e.target.value as CustomCasterType)}
                        className="folio-select w-full font-serif text-xs font-semibold text-[#181009]"
                      >
                        <option value="none">Nenhuma</option>
                        <option value="full">Completa</option>
                        <option value="half">Meia (1/2)</option>
                        <option value="pact">Pacto</option>
                        <option value="third">Parcial (1/3)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-serif italic text-[10.5px] text-[#5c462e]">
                        {customCasterType !== 'none' ? 'Atributo Mag.' : 'Qtd. Perícias'}
                      </label>
                      {customCasterType !== 'none' ? (
                        <select
                          aria-label="Atributo de Conjuração"
                          value={customSpellAbility}
                          onChange={(e) =>
                            setCustomSpellAbility(e.target.value as 'INT' | 'SAB' | 'CAR')
                          }
                          className="folio-select w-full font-ink-num text-xs font-bold text-[#181009]"
                        >
                          <option value="INT">INT</option>
                          <option value="SAB">SAB</option>
                          <option value="CAR">CAR</option>
                        </select>
                      ) : (
                        <InkNumberInput
                          min={1}
                          max={8}
                          fallbackValue={2}
                          value={customSkillCount}
                          onCommit={(v) => setCustomSkillCount(Math.max(1, Math.min(8, v ?? 2)))}
                          aria-label="Quantidade de perícias da classe"
                          className="w-full bg-transparent border-b border-[#3a2819]/55 text-center font-ink-num text-sm font-bold text-[#181009] focus:outline-none"
                        />
                      )}
                    </div>

                    <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-serif italic text-[11px] text-[#5c462e]">
                          Salvaguardas ({customSavingThrows.length}/2):
                        </span>
                        {ABILITY_ORDER.map((ab) => {
                          const active = customSavingThrows.includes(ab);
                          return (
                            <button
                              key={ab}
                              type="button"
                              onClick={() => toggleCustomSavingThrow(ab)}
                              className={`px-2 py-0.5 font-ink-num text-[11px] border cursor-pointer ${
                                active
                                  ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2] font-bold'
                                  : 'border-[#3a2819]/35 bg-[#f6ecd4] text-[#5c462e]'
                              }`}
                            >
                              {ab}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-3">
                        <WaxSealToggle
                          checked={customShield}
                          onChange={setCustomShield}
                          label="Usa Escudo (+2)"
                        />
                        {customCasterType !== 'none' && (
                          <div className="flex items-center gap-1 font-serif italic text-[11px] text-[#5c462e]">
                            <span>Perícias:</span>
                            <InkNumberInput
                              min={1}
                              max={8}
                              fallbackValue={2}
                              value={customSkillCount}
                              onCommit={(v) =>
                                setCustomSkillCount(Math.max(1, Math.min(8, v ?? 2)))
                              }
                              aria-label="Quantidade de perícias da classe"
                              className="w-8 bg-transparent border-b border-[#3a2819]/55 text-center font-ink-num text-xs font-bold text-[#181009] focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Multiclasses Adicionais */}
                {extraClasses.length > 0 && (
                  <div className="space-y-2 border-t border-[var(--ink-border-soft)]/60 pt-2">
                    {extraClasses.map((ec, idx) => {
                      const srdExtra = SRD_CLASSES.find((c) => c.id === ec.classId);
                      const isEcCustom = ec.classId === 'custom' || !srdExtra;
                      const otherLevels =
                        level +
                        extraClasses.reduce(
                          (sum, other) => (other.id === ec.id ? sum : sum + other.level),
                          0
                        );
                      const maxForThis = Math.max(1, 20 - otherLevels);

                      return (
                        <div
                          key={ec.id}
                          className="border border-[var(--ink-border-soft)]/55 bg-[#f6ecd4]/35 px-3 py-2 space-y-2"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                            <div className="sm:col-span-4">
                              <label className="block font-serif italic text-[10px] font-bold text-[#5c462e]">
                                Multiclasse #{idx + 1}
                              </label>
                              <select
                                aria-label={`Selecionar Multiclasse ${idx + 1}`}
                                value={ec.classId}
                                onChange={(e) => {
                                  const nextId = e.target.value;
                                  const nextSrd = SRD_CLASSES.find((c) => c.id === nextId);
                                  handleUpdateExtraClass(ec.id, {
                                    classId: nextId,
                                    hitDie: nextSrd?.hitDie || ec.hitDie,
                                    casterType: nextSrd?.casterType || ec.casterType,
                                    spellAbility: nextSrd
                                      ? toSpellAbility(nextSrd.spellcastingAbility)
                                      : ec.spellAbility,
                                    subclass: '',
                                    customSubclassMode: false,
                                  });
                                }}
                                className="folio-select w-full font-serif text-xs font-semibold text-[#181009]"
                              >
                                {SRD_CLASSES.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} (d{c.hitDie})
                                  </option>
                                ))}
                                <option value="custom">Outra (personalizada)...</option>
                              </select>
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block font-serif italic text-[10px] font-bold text-[#5c462e]">
                                Nível
                              </label>
                              <select
                                aria-label={`Nível da Multiclasse ${idx + 1}`}
                                value={ec.level}
                                onChange={(e) =>
                                  handleUpdateExtraClass(ec.id, { level: Number(e.target.value) })
                                }
                                className="folio-select w-full font-ink-num text-xs font-bold text-[#181009]"
                              >
                                {Array.from({ length: maxForThis }, (_, i) => i + 1).map((lv) => (
                                  <option key={lv} value={lv}>
                                    Nv {lv}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-5">
                              <label className="block font-serif italic text-[10px] font-bold text-[#5c462e]">
                                Subclasse
                              </label>
                              {isEcCustom ? (
                                <input
                                  type="text"
                                  value={ec.subclass}
                                  onChange={(e) =>
                                    handleUpdateExtraClass(ec.id, { subclass: e.target.value })
                                  }
                                  placeholder="Subclasse (opcional)..."
                                  className="w-full bg-transparent border-b border-[#3a2819]/50 pb-0.5 font-serif text-xs text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                                />
                              ) : (
                                <div className="space-y-1">
                                  <select
                                    aria-label={`Subclasse da Multiclasse ${idx + 1}`}
                                    value={
                                      ec.customSubclassMode
                                        ? '__custom__'
                                        : !ec.subclass
                                          ? ''
                                          : srdExtra.subclasses.includes(ec.subclass)
                                            ? ec.subclass
                                            : '__custom__'
                                    }
                                    onChange={(e) => {
                                      if (e.target.value === '__custom__') {
                                        handleUpdateExtraClass(ec.id, {
                                          customSubclassMode: true,
                                          subclass: '',
                                        });
                                      } else {
                                        handleUpdateExtraClass(ec.id, {
                                          customSubclassMode: false,
                                          subclass: e.target.value,
                                        });
                                      }
                                    }}
                                    className="folio-select w-full font-serif text-xs font-semibold text-[#181009]"
                                  >
                                    <option value="">Nenhuma</option>
                                    {srdExtra.subclasses.map((sc) => (
                                      <option key={sc} value={sc}>
                                        {sc}
                                      </option>
                                    ))}
                                    <option value="__custom__">Outra...</option>
                                  </select>
                                  {(ec.customSubclassMode ||
                                    (Boolean(ec.subclass) &&
                                      !srdExtra.subclasses.includes(ec.subclass))) && (
                                    <input
                                      type="text"
                                      value={ec.subclass}
                                      onChange={(e) =>
                                        handleUpdateExtraClass(ec.id, { subclass: e.target.value })
                                      }
                                      placeholder="Nome da subclasse..."
                                      className="w-full bg-transparent border-b border-[#3a2819]/45 pb-0.5 font-serif text-[11px] text-[#181009] focus:outline-none"
                                    />
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleRemoveExtraClass(ec.id)}
                                className="p-1 text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
                                title="Remover multiclasse"
                                aria-label={`Remover multiclasse ${idx + 1}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {isEcCustom && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-[#3a2819]/15 text-[11px]">
                              <input
                                type="text"
                                value={ec.customName}
                                onChange={(e) =>
                                  handleUpdateExtraClass(ec.id, { customName: e.target.value })
                                }
                                placeholder="Nome da classe..."
                                className="bg-transparent border-b border-[#3a2819]/45 pb-0.5 font-serif font-semibold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                              />
                              <select
                                aria-label="Dado de Vida da multiclasse"
                                value={ec.hitDie}
                                onChange={(e) =>
                                  handleUpdateExtraClass(ec.id, {
                                    hitDie: Number(e.target.value) as 6 | 8 | 10 | 12,
                                  })
                                }
                                className="folio-select font-ink-num font-bold text-[11px]"
                              >
                                <option value={6}>DV d6</option>
                                <option value={8}>DV d8</option>
                                <option value={10}>DV d10</option>
                                <option value={12}>DV d12</option>
                              </select>
                              <select
                                aria-label="Conjuração da multiclasse"
                                value={ec.casterType}
                                onChange={(e) =>
                                  handleUpdateExtraClass(ec.id, {
                                    casterType: e.target.value as CustomCasterType,
                                  })
                                }
                                className="folio-select font-serif text-[11px]"
                              >
                                <option value="none">Sem magia</option>
                                <option value="full">Magia Completa</option>
                                <option value="half">Meia (1/2)</option>
                                <option value="pact">Pacto</option>
                                <option value="third">Parcial (1/3)</option>
                              </select>
                              <select
                                aria-label="Atributo mágico da multiclasse"
                                value={ec.spellAbility}
                                onChange={(e) =>
                                  handleUpdateExtraClass(ec.id, {
                                    spellAbility: e.target.value as 'INT' | 'SAB' | 'CAR',
                                  })
                                }
                                className="folio-select font-ink-num text-[11px]"
                              >
                                <option value="INT">INT</option>
                                <option value="SAB">SAB</option>
                                <option value="CAR">CAR</option>
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={totalLevel >= 20 || extraClasses.length >= 3}
                    onClick={handleAddExtraClass}
                    className="inline-flex items-center gap-1 border border-[var(--ink-border-soft)] bg-[#f6ecd4]/55 px-2.5 py-0.5 font-serif italic text-[11px] font-bold text-[var(--ink-accent)] hover:border-[var(--ink-accent)] disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Adicionar Multiclasse</span>
                  </button>

                  {extraClasses.length > 0 && (
                    <span className="font-serif italic text-[11px] text-[#5c462e]">
                      Dados de Vida: <strong className="font-ink-num text-[#181009]">{previewHitDiceLabel}</strong>
                    </span>
                  )}
                </div>
              </BuilderBalloon>

              {/* Balão 2: Espécie & Antecedente (Origem) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <BuilderBalloon title="Espécie">
                  <select
                    aria-label="Selecionar Espécie"
                    value={speciesId}
                    onChange={(e) => setSpeciesId(e.target.value)}
                    className="folio-select w-full font-serif text-sm font-semibold text-[#181009]"
                  >
                    {SRD_SPECIES.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name} ({sp.speedLabel} · {sp.size})
                      </option>
                    ))}
                    <option value="custom">Outra (personalizada)...</option>
                  </select>

                  {speciesId === 'custom' ? (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-6">
                          <label className="block font-serif italic text-[10px] text-[#5c462e]">
                            Nome
                          </label>
                          <input
                            type="text"
                            value={customSpecies}
                            onChange={(e) => setCustomSpecies(e.target.value)}
                            placeholder="Nome da espécie..."
                            className="w-full bg-transparent border-b border-[#3a2819]/55 pb-0.5 font-serif text-xs font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                          />
                        </div>
                        <div className="col-span-3">
                          <label className="block font-serif italic text-[10px] text-[#5c462e]">
                            Tamanho
                          </label>
                          <select
                            aria-label="Tamanho da espécie"
                            value={customSpeciesSize}
                            onChange={(e) =>
                              setCustomSpeciesSize(
                                e.target.value as 'Pequeno' | 'Médio' | 'Grande'
                              )
                            }
                            className="folio-select w-full font-serif text-[11px] font-semibold text-[#181009]"
                          >
                            <option value="Pequeno">Pequeno</option>
                            <option value="Médio">Médio</option>
                            <option value="Grande">Grande</option>
                          </select>
                        </div>
                        <div className="col-span-3">
                          <label className="block font-serif italic text-[10px] text-[#5c462e]">
                            Desl. (m)
                          </label>
                          <InkNumberInput
                            allowDecimal
                            min={1.5}
                            max={30}
                            fallbackValue={9}
                            value={customSpeciesSpeed}
                            onCommit={(v) => setCustomSpeciesSpeed(v ?? 9)}
                            aria-label="Deslocamento da espécie em metros"
                            className="w-full bg-transparent border-b border-[#3a2819]/55 text-center font-ink-num text-xs font-bold text-[#181009] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={customSpeciesTraitName}
                          onChange={(e) => setCustomSpeciesTraitName(e.target.value)}
                          placeholder="Traço especial (opcional)..."
                          className="w-full bg-transparent border-b border-[#3a2819]/40 pb-0.5 font-serif text-[11px] text-[#181009] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={customSpeciesTraitNote}
                          onChange={(e) => setCustomSpeciesTraitNote(e.target.value)}
                          placeholder="Resumo do efeito..."
                          className="w-full bg-transparent border-b border-[#3a2819]/40 pb-0.5 font-serif text-[11px] text-[#181009] focus:outline-none"
                        />
                      </div>

                      <WaxSealToggle
                        checked={customSpeciesHpBoost}
                        onChange={setCustomSpeciesHpBoost}
                        label="+1 PV/nível (tenacidade)"
                      />
                    </div>
                  ) : (
                    <p className="font-serif italic text-[11px] text-[#5c462e]">
                      {selectedSpecies.mechanicalSummary}
                    </p>
                  )}
                </BuilderBalloon>

                <BuilderBalloon title="Antecedente & Origem">
                  <select
                    aria-label="Selecionar Antecedente"
                    value={backgroundId}
                    onChange={(e) => handleBackgroundSelect(e.target.value)}
                    className="folio-select w-full font-serif text-sm font-semibold text-[#181009]"
                  >
                    {SRD_BACKGROUNDS.map((bg) => (
                      <option key={bg.id} value={bg.id}>
                        {bg.name} — {bg.originFeat}
                      </option>
                    ))}
                    <option value="custom">Outro (personalizado)...</option>
                  </select>

                  {backgroundId === 'custom' && (
                    <input
                      type="text"
                      value={customBackground}
                      onChange={(e) => setCustomBackground(e.target.value)}
                      placeholder="Nome do antecedente..."
                      className="w-full bg-transparent border-b border-[#3a2819]/55 px-1 py-0.5 font-serif text-xs font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                    />
                  )}

                  <div className="space-y-1.5 text-[11px] font-serif">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#5c462e] italic">Bônus:</span>
                      <button
                        type="button"
                        onClick={() => setOriginPattern('2-1')}
                        className={`px-2 py-0.5 border cursor-pointer ${
                          originPattern === '2-1'
                            ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2] font-bold'
                            : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                        }`}
                      >
                        +2 e +1
                      </button>
                      <button
                        type="button"
                        onClick={() => setOriginPattern('1-1-1')}
                        className={`px-2 py-0.5 border cursor-pointer ${
                          originPattern === '1-1-1'
                            ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2] font-bold'
                            : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                        }`}
                      >
                        +1 / +1 / +1
                      </button>
                    </div>

                    {originPattern === '2-1' ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#5c462e]">+2</span>
                        <select
                          aria-label="Atributo +2 do Antecedente"
                          value={
                            allowedOriginPool.includes(plusTwoAbility)
                              ? plusTwoAbility
                              : allowedOriginPool[0]
                          }
                          onChange={(e) => {
                            const next = e.target.value as AbilityName;
                            setPlusTwoAbility(next);
                            if (next === plusOneAbility) {
                              setPlusOneAbility(
                                allowedOriginPool.find((a) => a !== next) || next
                              );
                            }
                          }}
                          className="folio-select px-1.5 py-0.5 font-bold"
                        >
                          {allowedOriginPool.map((ab) => (
                            <option key={ab} value={ab}>
                              {ab}
                            </option>
                          ))}
                        </select>
                        <span className="text-[#5c462e]">+1</span>
                        <select
                          aria-label="Atributo +1 do Antecedente"
                          value={
                            allowedOriginPool.includes(plusOneAbility) &&
                            plusOneAbility !== plusTwoAbility
                              ? plusOneAbility
                              : allowedOriginPool.find((ab) => ab !== plusTwoAbility) ||
                                allowedOriginPool[0]
                          }
                          onChange={(e) => setPlusOneAbility(e.target.value as AbilityName)}
                          className="folio-select px-1.5 py-0.5 font-bold"
                        >
                          {allowedOriginPool
                            .filter((ab) => ab !== plusTwoAbility)
                            .map((ab) => (
                              <option key={ab} value={ab}>
                                {ab}
                              </option>
                            ))}
                        </select>
                      </div>
                    ) : backgroundId === 'custom' ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[#5c462e] italic mr-0.5">
                          +1 em ({customOneEachAbilities.length}/3):
                        </span>
                        {ABILITY_ORDER.map((ab) => {
                          const active = customOneEachAbilities.includes(ab);
                          return (
                            <button
                              key={ab}
                              type="button"
                              onClick={() => toggleOneEachAbility(ab)}
                              className={`px-1.5 py-0.5 font-ink-num text-[10.5px] border cursor-pointer ${
                                active
                                  ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2] font-bold'
                                  : 'border-[#3a2819]/35 bg-[#f6ecd4] text-[#5c462e]'
                              }`}
                            >
                              {ab}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[#5c462e] italic block">
                        +1 em {selectedBg.allowedAbilities.join(', ')}
                      </span>
                    )}

                    {backgroundId === 'custom' && (
                      <div className="pt-1 border-t border-[#3a2819]/20 space-y-1">
                        <span className="block font-serif italic text-[10.5px] text-[#5c462e]">
                          Perícias de Origem ({customBgSkills.length}/2):
                        </span>
                        <div className="flex flex-wrap gap-1 max-h-[58px] overflow-y-auto antique-scrollbar">
                          {DEFAULT_SKILLS_DEF.map((sk) => {
                            const chosen = customBgSkills.includes(sk.id);
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() => toggleCustomBgSkill(sk.id)}
                                className={`px-1.5 py-[1px] text-[10px] border cursor-pointer ${
                                  chosen
                                    ? 'border-[#3a2819] bg-[#3a2819] text-[#f4ead2] font-bold'
                                    : 'border-[#3a2819]/30 bg-[#f6ecd4] text-[#5c462e]'
                                }`}
                              >
                                {sk.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </BuilderBalloon>
              </div>

              {/* Balão 3: Atributos */}
              <BuilderBalloon title="Atributos">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-serif">
                    {abilityMethod === 'point-buy' && (
                      <span
                        className={`font-ink-num text-xs font-bold px-2 py-0.5 border ${
                          pointBuyInfo.valid
                            ? 'border-[#3a5a3a]/50 bg-[#3a5a3a]/10 text-[#1d3b1d]'
                            : 'border-[#7a1818] bg-[#7a1818]/15 text-[#7a1818]'
                        }`}
                      >
                        Restam {pointBuyInfo.remaining} / 27 pts
                      </span>
                    )}
                    {abilityMethod === 'standard' && (
                      <span className="italic text-[11px] text-[#5c462e]">
                        Troque livremente os valores entre os atributos
                      </span>
                    )}
                    {abilityMethod === 'roll' && (
                      <span className="italic text-[11px] text-[#5c462e]">
                        {swapSourceAbility
                          ? `Clique em outro atributo para trocar com ${swapSourceAbility}`
                          : 'Clique em dois atributos para trocar'}
                      </span>
                    )}
                    {abilityMethod === 'manual' && (
                      <span className="italic text-[11px] text-[#5c462e]">
                        Edição numérica livre
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-serif">
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('standard')}
                      className={`px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'standard'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      Padrão (15..8)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('point-buy')}
                      className={`px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'point-buy'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      Compra 27 pts
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('roll')}
                      className={`flex items-center gap-1 px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'roll'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      <Dices className="h-3.5 w-3.5" />
                      <span>Rolar 4d6↓</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch('manual')}
                      className={`px-2 py-1 border cursor-pointer ${
                        abilityMethod === 'manual'
                          ? 'border-[#181009] bg-[#2a1b0e] text-[#f4ead2] font-bold'
                          : 'border-[#3a2819]/35 bg-[#f6ecd4]'
                      }`}
                    >
                      Manual
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ABILITY_ORDER.map((ab) => {
                    const baseVal = baseScores[ab];
                    const finalVal = finalScores[ab];
                    const bonus = finalVal - baseVal;
                    const mod = calcAbilityModifier(finalVal);
                    const isPrimary = !isCustomClass && selectedClass.primaryAbilities.includes(ab);
                    const isSwapSelected = swapSourceAbility === ab;

                    return (
                      <div
                        key={ab}
                        onClick={
                          abilityMethod === 'roll'
                            ? () => handleSwapAbilityClick(ab)
                            : undefined
                        }
                        className={`border p-2 text-center transition-colors ${
                          abilityMethod === 'roll' ? 'cursor-pointer' : ''
                        } ${
                          isSwapSelected
                            ? 'border-[var(--ink-accent)] bg-[#e4c89b]/70 ring-1 ring-[var(--ink-accent)]'
                            : isPrimary
                              ? 'border-[#7a1818]/65 bg-[#7a1818]/[0.07]'
                              : 'border-[#3a2819]/30 bg-[#f6ecd4]/80'
                        }`}
                      >
                        <div className="font-serif text-[11px] font-bold text-[#5c462e]">
                          {ab} {isPrimary && '★'}
                        </div>

                        <div className="flex items-center justify-center gap-1 my-1">
                          {abilityMethod === 'standard' ? (
                            <select
                              aria-label={`Valor base de ${ab}`}
                              value={baseVal}
                              onChange={(e) =>
                                handleAssignStandardScore(ab, Number(e.target.value))
                              }
                              className="folio-select font-ink-num text-base font-bold text-[#181009] px-1 text-center cursor-pointer"
                            >
                              {STANDARD_VALUES.map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          ) : abilityMethod === 'point-buy' ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setBaseScores((p) => ({ ...p, [ab]: Math.max(8, p[ab] - 1) }))
                                }
                                className="w-5 h-5 border border-[#3a2819]/40 text-xs font-bold hover:bg-[#e5d2af] cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-ink-num text-base font-bold text-[#181009]">
                                {finalVal}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setBaseScores((p) => ({ ...p, [ab]: Math.min(15, p[ab] + 1) }))
                                }
                                className="w-5 h-5 border border-[#3a2819]/40 text-xs font-bold hover:bg-[#e5d2af] cursor-pointer"
                              >
                                +
                              </button>
                            </>
                          ) : abilityMethod === 'manual' ? (
                            <InkNumberInput
                              min={1}
                              max={30}
                              fallbackValue={10}
                              value={baseVal}
                              onCommit={(val) =>
                                setBaseScores((p) => ({
                                  ...p,
                                  [ab]: Math.max(1, Math.min(30, val ?? 10)),
                                }))
                              }
                              aria-label={`Valor base manual de ${ab}`}
                              className="w-11 bg-transparent border-b border-[#3a2819]/50 text-center font-ink-num text-base font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                            />
                          ) : (
                            <span className="font-ink-num text-lg font-bold text-[#181009]">
                              {finalVal}
                            </span>
                          )}
                        </div>

                        <div className="font-ink-num text-xs font-bold text-[#7a1818]">
                          {abilityMethod === 'standard' || abilityMethod === 'manual'
                            ? `${finalVal} (${formatModifier(mod)})`
                            : formatModifier(mod)}
                          {bonus > 0 && (
                            <span className="text-[10px] text-[#5c462e] ml-1">(+{bonus})</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </BuilderBalloon>

              {/* Balão 4: Talento, Perícias & Equipamento */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <BuilderBalloon title="Talento & Equipamento">
                  <div className="space-y-2">
                    <div>
                      <label className="block font-serif italic text-[11px] font-bold text-[#5c462e] mb-1">
                        Talento
                      </label>
                      <select
                        aria-label="Talento de Origem"
                        value={
                          customOriginFeatMode || !knownFeatNames.includes(originFeat)
                            ? '__custom__'
                            : originFeat
                        }
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setCustomOriginFeatMode(true);
                          } else {
                            setCustomOriginFeatMode(false);
                            setOriginFeat(e.target.value);
                            if (e.target.value === 'Vigoroso') {
                              setExtraHpPerLevelBoost(true);
                            }
                          }
                        }}
                        className="folio-select w-full font-serif text-xs font-semibold text-[#181009]"
                      >
                        {SRD_ORIGIN_FEATS.map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                        <option value="Vigoroso">Vigoroso (+2 PV/nível)</option>
                        <option value="__custom__">Outro (personalizado)...</option>
                      </select>

                      {(customOriginFeatMode || !knownFeatNames.includes(originFeat)) && (
                        <div className="space-y-1.5 mt-1.5">
                          <input
                            type="text"
                            value={originFeat}
                            onChange={(e) => setOriginFeat(e.target.value)}
                            placeholder="Nome do talento..."
                            className="w-full bg-transparent border-b border-[#3a2819]/50 pb-0.5 font-serif text-xs font-bold text-[#181009] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={customOriginFeatNote}
                            onChange={(e) => setCustomOriginFeatNote(e.target.value)}
                            placeholder="Efeito ou resumo (opcional)..."
                            className="w-full bg-transparent border-b border-[#3a2819]/35 pb-0.5 font-serif text-[11px] text-[#181009] focus:outline-none"
                          />
                        </div>
                      )}

                      {originFeat &&
                        !customOriginFeatMode &&
                        SRD_ORIGIN_FEATS.some((f) => f.name === originFeat) && (
                          <p className="font-serif italic text-[11px] text-[#5c462e] mt-1">
                            {SRD_ORIGIN_FEATS.find((f) => f.name === originFeat)?.mechanicNote}
                          </p>
                        )}
                    </div>

                    {isCustomClass && addStartingGear && (
                      <div className="grid grid-cols-2 gap-2 border-t border-[#3a2819]/20 pt-2">
                        <div>
                          <label className="block font-serif italic text-[10px] text-[#5c462e]">
                            Armadura
                          </label>
                          <select
                            aria-label="Armadura inicial personalizada"
                            value={customArmorName}
                            onChange={(e) => setCustomArmorName(e.target.value)}
                            className="folio-select w-full font-serif text-[11px] text-[#181009]"
                          >
                            <option value="">Sem Armadura</option>
                            {SRD_ARMORS.filter((a) => a.category !== 'shield').map((a) => (
                              <option key={a.name} value={a.name}>
                                {a.name} (CA {a.baseAc})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-serif italic text-[10px] text-[#5c462e]">
                            Arma principal
                          </label>
                          <select
                            aria-label="Arma inicial personalizada"
                            value={customWeaponName}
                            onChange={(e) => setCustomWeaponName(e.target.value)}
                            className="folio-select w-full font-serif text-[11px] text-[#181009]"
                          >
                            <option value="">Nenhuma</option>
                            {SRD_WEAPONS.map((w) => (
                              <option key={w.name} value={w.name}>
                                {w.name} ({w.damage})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </BuilderBalloon>

                <BuilderBalloon
                  title={`Perícias (${selectedClassSkills.length}/${effectiveSkillCount})`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {skillPool.map((sk) => {
                        const fromBg = effectiveBgSkills.includes(sk.id);
                        const chosen = fromBg || selectedClassSkills.includes(sk.id);
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            disabled={fromBg}
                            onClick={() => toggleClassSkill(sk.id)}
                            className={`px-2 py-0.5 text-[11px] font-serif border transition-colors cursor-pointer ${
                              fromBg
                                ? 'border-[#3a2819]/40 bg-[#3a2819]/20 text-[#181009] font-bold cursor-not-allowed'
                                : chosen
                                  ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2] font-bold'
                                  : 'border-[#3a2819]/30 bg-[#f6ecd4] text-[#5c462e]'
                            }`}
                            title={fromBg ? 'Origem' : undefined}
                          >
                            {sk.name} {fromBg ? '(Origem)' : ''}
                          </button>
                        );
                      })}
                    </div>

                    {!isCustomClass && (
                      <div className="pt-0.5">
                        <WaxSealToggle
                          checked={unlockAllSkills}
                          onChange={setUnlockAllSkills}
                          label="Liberar todas as 18 perícias"
                        />
                      </div>
                    )}
                  </div>
                </BuilderBalloon>
              </div>

              {/* Resumo, PV Personalizado & Aplicar */}
              <div className="relative bg-[#e8d5b3]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <RightPageBaroqueFrame cornerSize={20} insetPx={2.5} />
                <div className="relative z-10 flex-1 space-y-2 text-xs font-serif text-[#181009]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-bold">
                    <span className="flex items-center gap-1 text-[var(--ink-accent)]">
                      <Shield className="h-3.5 w-3.5" /> PV Máx:{' '}
                      {hpMode === 'manual' ? (
                        <InkNumberInput
                          min={1}
                          max={999}
                          fallbackValue={averageMaxHp}
                          value={manualHpValue}
                          onCommit={(v) => setManualHpValue(Math.max(1, v ?? averageMaxHp))}
                          aria-label="PV Máximo Manual"
                          className="w-12 bg-transparent border-b-[1.5px] border-[var(--ink-accent)] text-center font-ink-num text-sm font-black text-[var(--ink-accent)] focus:outline-none"
                        />
                      ) : (
                        <span className="font-ink-num">{previewMaxHp}</span>
                      )}{' '}
                      <span className="font-ink-num font-normal text-[#5c462e]">
                        ({previewHitDiceLabel})
                      </span>
                    </span>

                    <div className="inline-flex items-center gap-1 text-[10.5px] font-normal">
                      {(
                        [
                          { id: 'average', label: 'Média' },
                          { id: 'roll', label: 'Rolar DV' },
                          { id: 'manual', label: 'Manual' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectHpMode(opt.id)}
                          className={`px-1.5 py-[1px] border cursor-pointer transition-colors ${
                            hpMode === opt.id
                              ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f6ecd4] font-bold'
                              : 'border-[var(--ink-border-soft)] bg-[#f6ecd4]/55 text-[#5c462e] hover:text-[#181009]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                      {hpMode === 'roll' && (
                        <button
                          type="button"
                          onClick={handleRerollHp}
                          className="inline-flex items-center gap-0.5 px-1.5 py-[1px] border border-[var(--ink-border-soft)] bg-[#f6ecd4]/70 text-[var(--ink-accent)] font-bold hover:border-[var(--ink-accent)] cursor-pointer"
                          title="Rolar Dados de Vida novamente"
                        >
                          <Dices className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <span>C.A. Est.: {previewAc}</span>
                    <span>Desloc.: {previewSpeedLabel}</span>
                    {previewCasterType !== 'none' && firstCasterEntry && (
                      <span>Conjuração: {firstCasterEntry.spellcastingAbility || customSpellAbility}</span>
                    )}
                  </div>

                  {hpMode === 'roll' && rolledHpEntries.length === totalLevel && (
                    <div className="font-ink-num text-[10.5px] text-[#5c462e] leading-snug">
                      Rolagens:{' '}
                      {rolledHpEntries
                        .map((e, i) =>
                          i === 0 ? `${e.rolled}(Nv1)` : `${e.rolled}`
                        )
                        .join(' + ')}{' '}
                      {previewConMod !== 0 &&
                        `${previewConMod >= 0 ? '+' : '−'} ${Math.abs(previewConMod * totalLevel)} CON`}
                      {previewTough ? ` + ${totalLevel * 2} Vigoroso` : ''}
                      {previewDwarf ? ` + ${totalLevel} Tenacidade` : ''}
                      {' = '}
                      <strong className="text-[var(--ink-accent)]">{rolledMaxHp} PV</strong>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] italic text-[#5c462e]">
                    <WaxSealToggle
                      checked={applyHpAndHitDice}
                      onChange={setApplyHpAndHitDice}
                      label="PV e Dados de Vida"
                    />
                    <WaxSealToggle
                      checked={applyAcSpeedAndSlots}
                      onChange={setApplyAcSpeedAndSlots}
                      label="C.A., deslocamento e espaços"
                    />
                    <WaxSealToggle
                      checked={addStartingGear}
                      onChange={setAddStartingGear}
                      label="Equipamento inicial"
                    />
                    <WaxSealToggle
                      checked={extraHpPerLevelBoost}
                      onChange={setExtraHpPerLevelBoost}
                      label="+2 PV/nível"
                    />
                    {!isCustomClass && selectedClass.casterType === 'none' && (
                      <WaxSealToggle
                        checked={thirdCasterEnabled}
                        onChange={setThirdCasterEnabled}
                        label="Conjuração 1/3"
                      />
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={abilityMethod === 'point-buy' && !pointBuyInfo.valid}
                  onClick={handleApplyFullBuild}
                  className="relative z-10 shrink-0 flex items-center justify-center gap-2 border border-[var(--ink-accent)] bg-[var(--ink-accent)] px-4 py-2 font-serif text-sm font-bold text-[#f4ead2] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  <span>Aplicar</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
