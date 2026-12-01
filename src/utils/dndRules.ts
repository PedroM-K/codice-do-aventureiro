import type {
  AbilityName,
  AbilityScore,
  ACBonus,
  AcFormulaType,
  CharacterSheet,
  InventoryItem,
  RollMode,
  SavingThrowEntry,
  SkillDefinition,
  SpellSlotLevel,
} from '../types/dnd';
import {
  findSrdClassByName,
  FULL_CASTER_SLOTS,
  HALF_CASTER_SLOTS_2024,
  PACT_MAGIC_SLOTS_2024,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  XP_BY_LEVEL,
} from '../constants/srd2024Data';

export interface D20CalcOptions {
  exhaustionLevel?: number;
  jackOfAllTrades?: boolean;
  alertFeat?: boolean;
  profBonus?: number;
}

export function calcExhaustionD20Penalty(exhaustionLevel?: number): number {
  const lvl = Math.max(0, Math.min(6, Math.floor(exhaustionLevel || 0)));
  return lvl === 0 ? 0 : -(lvl * 2);
}

export function hasFeatNamed(sheet: CharacterSheet, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  const list = [sheet.profile.originFeat || '', ...(sheet.profile.feats || [])];
  return list.some((entry) => entry.trim().toLowerCase().includes(needle));
}

export function isBardJackOfAllTrades(sheet: CharacterSheet): boolean {
  return (
    sheet.profile.characterClass.trim().toLowerCase() === 'bardo' &&
    (sheet.profile.level || 0) >= 2
  );
}

export function calcSheetD20Options(sheet: CharacterSheet): D20CalcOptions {
  const profBonus = calcProficiencyBonus(sheet.profile.level, sheet.overrideProficiencyBonus);
  return {
    exhaustionLevel: sheet.exhaustionLevel || 0,
    jackOfAllTrades: isBardJackOfAllTrades(sheet),
    alertFeat: hasFeatNamed(sheet, 'alerta'),
    profBonus,
  };
}

/**
 * Redução automática de deslocamento por Exaustão (2024: -1,5 m × nível) e armadura pesada sem FOR mínima (-3 m).
 */
export function calcEffectiveSpeed(
  baseSpeed: string | undefined,
  exhaustionLevel?: number,
  heavyArmorPenalty = false
): { label: string; baseMeters: number | null; effectiveMeters: number | null; reducedBy: number } {
  const raw = (baseSpeed || '').trim();
  const exh = Math.max(0, Math.min(6, Math.floor(exhaustionLevel || 0)));
  const reducedBy = exh * 1.5 + (heavyArmorPenalty ? 3 : 0);

  if (!raw) {
    return { label: '—', baseMeters: null, effectiveMeters: null, reducedBy };
  }

  const match = raw.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) {
    return { label: raw, baseMeters: null, effectiveMeters: null, reducedBy };
  }

  const baseMeters = parseFloat(match[1].replace(',', '.'));
  const effectiveMeters = Math.max(0, Math.round((baseMeters - reducedBy) * 10) / 10);
  const formatted = Number.isInteger(effectiveMeters)
    ? `${effectiveMeters} m`
    : `${effectiveMeters.toString().replace('.', ',')} m`;

  return {
    label: reducedBy > 0 ? formatted : raw,
    baseMeters,
    effectiveMeters,
    reducedBy,
  };
}

/**
 * Bônus de Proficiência baseado no nível do personagem (D&D 5e):
 * Níveis 1-4: +2, 5-8: +3, 9-12: +4, 13-16: +5, 17-20: +6
 * Fórmula: Math.ceil(nivel / 4) + 1
 */
export function calcProficiencyBonus(level: number, override?: number): number {
  if (override !== undefined && !isNaN(override)) {
    return override;
  }
  if (!level || level <= 0) {
    return 0;
  }
  const lvl = Math.min(20, level);
  return Math.ceil(lvl / 4) + 1;
}

/**
 * Modificador de Atributo (D&D 5e):
 * Se o atributo for 0 (ficha zerada), o modificador retorna 0.
 * A partir de 1, calcula Math.floor((valor - 10) / 2).
 */
export function calcAbilityModifier(score: number, override?: number): number {
  if (override !== undefined && !isNaN(override)) {
    return override;
  }
  if (!score || score <= 0) {
    return 0;
  }
  return Math.floor((score - 10) / 2);
}

/**
 * Formata modificador com sinal (+X ou -X)
 */
export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

/**
 * Cálculo total de perícia (suporta Exaustão 2024 e Pau pra Toda Obra de Bardo)
 */
export function calcSkillTotal(
  skill: SkillDefinition,
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  options?: D20CalcOptions
): { total: number; abilityMod: number; trainingBonus: number; isOverridden: boolean } {
  const abilityScore = abilities[skill.ability]?.value ?? 0;
  const abilityMod = calcAbilityModifier(abilityScore, abilities[skill.ability]?.overrideModifier);

  let trainingBonus = 0;
  if (skill.proficiency === 'proficient') {
    trainingBonus = profBonus;
  } else if (skill.proficiency === 'expert') {
    trainingBonus = profBonus * 2;
  } else if (options?.jackOfAllTrades && profBonus > 0) {
    trainingBonus = Math.floor(profBonus / 2);
  }

  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  const calculated = abilityMod + trainingBonus + (skill.extraBonus || 0) + exhPenalty;

  if (skill.overrideTotal !== undefined && !isNaN(skill.overrideTotal)) {
    return {
      total: skill.overrideTotal,
      abilityMod,
      trainingBonus,
      isOverridden: true,
    };
  }

  return {
    total: calculated,
    abilityMod,
    trainingBonus,
    isOverridden: false,
  };
}

/**
 * Cálculo total da Classe de Armadura (C.A.)
 */
export function calcACTotal(
  acBase: number,
  bonuses: ACBonus[],
  overrideAc?: number
): { total: number; bonusSum: number; isOverridden: boolean } {
  const activeBonuses = bonuses.filter((b) => b.active);
  const bonusSum = activeBonuses.reduce((acc, b) => acc + (b.value || 0), 0);
  const calculated = acBase + bonusSum;

  if (overrideAc !== undefined && !isNaN(overrideAc)) {
    return {
      total: overrideAc,
      bonusSum,
      isOverridden: true,
    };
  }

  return {
    total: calculated,
    bonusSum,
    isOverridden: false,
  };
}

/**
 * CD de Salvaguarda de Magia: 8 + Bônus de Proficiência + Modificador de Conjuração
 */
export function calcSpellSaveDC(
  spellcastingAbility: AbilityName,
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  overrideDc?: number
): { dc: number; isOverridden: boolean } {
  if (overrideDc !== undefined && !isNaN(overrideDc)) {
    return { dc: overrideDc, isOverridden: true };
  }
  const abilityScore = abilities[spellcastingAbility]?.value ?? 0;
  if (abilityScore === 0 && profBonus === 0) {
    return { dc: 0, isOverridden: false };
  }
  const mod = calcAbilityModifier(abilityScore, abilities[spellcastingAbility]?.overrideModifier);
  return { dc: 8 + profBonus + mod, isOverridden: false };
}

/**
 * Bônus de Ataque Mágico: Bônus de Proficiência + Modificador de Conjuração
 */
export function calcSpellAttackMod(
  spellcastingAbility: AbilityName,
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  overrideAtk?: number
): { mod: number; isOverridden: boolean } {
  if (overrideAtk !== undefined && !isNaN(overrideAtk)) {
    return { mod: overrideAtk, isOverridden: true };
  }
  const abilityScore = abilities[spellcastingAbility]?.value ?? 0;
  if (abilityScore === 0 && profBonus === 0) {
    return { mod: 0, isOverridden: false };
  }
  const abilityMod = calcAbilityModifier(abilityScore, abilities[spellcastingAbility]?.overrideModifier);
  return { mod: profBonus + abilityMod, isOverridden: false };
}

/**
 * Aplicação de Dano de acordo com a regra estrita do D&D 5e
 */
export function applyDamageRule(
  currentHp: number,
  tempHpActive: boolean,
  tempHpCurrent: number,
  damageAmount: number
): {
  newCurrentHp: number;
  newTempHpActive: boolean;
  newTempHpCurrent: number;
  tempHpAbsorbed: number;
  currentHpDamage: number;
} {
  const dmg = Math.max(0, damageAmount);
  if (dmg === 0) {
    return {
      newCurrentHp: currentHp,
      newTempHpActive: tempHpActive,
      newTempHpCurrent: tempHpCurrent,
      tempHpAbsorbed: 0,
      currentHpDamage: 0,
    };
  }

  if (tempHpActive && tempHpCurrent > 0) {
    if (dmg < tempHpCurrent) {
      return {
        newCurrentHp: currentHp,
        newTempHpActive: true,
        newTempHpCurrent: tempHpCurrent - dmg,
        tempHpAbsorbed: dmg,
        currentHpDamage: 0,
      };
    } else {
      const absorbed = tempHpCurrent;
      const excessDamage = dmg - tempHpCurrent;
      return {
        newCurrentHp: Math.max(0, currentHp - excessDamage),
        newTempHpActive: false,
        newTempHpCurrent: 0,
        tempHpAbsorbed: absorbed,
        currentHpDamage: excessDamage,
      };
    }
  }

  return {
    newCurrentHp: Math.max(0, currentHp - dmg),
    newTempHpActive: tempHpActive,
    newTempHpCurrent: tempHpCurrent,
    tempHpAbsorbed: 0,
    currentHpDamage: dmg,
  };
}

/**
 * Aplicação de Cura (não zera o PV caso hpMax ainda esteja em 0)
 */
export function applyHealingRule(currentHp: number, maxHp: number, healAmount: number): number {
  const heal = Math.max(0, healAmount);
  if (maxHp <= 0) {
    return currentHp + heal;
  }
  return Math.min(maxHp, currentHp + heal);
}

/**
 * Cálculo de Salvaguarda (Teste de Resistência) por atributo
 */
export function calcSavingThrowTotal(
  ability: AbilityScore | undefined,
  entry: SavingThrowEntry | undefined,
  profBonus: number,
  options?: D20CalcOptions
): { total: number; proficient: boolean; isOverridden: boolean } {
  const mod = calcAbilityModifier(ability?.value ?? 0, ability?.overrideModifier);
  const proficient = !!entry?.proficient;
  if (entry?.override !== undefined && !isNaN(entry.override)) {
    return { total: entry.override, proficient, isOverridden: true };
  }
  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  return {
    total: mod + (proficient ? profBonus : 0) + exhPenalty,
    proficient,
    isOverridden: false,
  };
}

/**
 * Iniciativa (Modificador de Destreza + Alerta 2024 + Exaustão ou ajuste manual)
 */
export function calcInitiativeTotal(
  abilities: Record<AbilityName, AbilityScore>,
  override?: number,
  options?: D20CalcOptions
): { total: number; isOverridden: boolean } {
  if (override !== undefined && !isNaN(override)) {
    return { total: override, isOverridden: true };
  }
  const des = abilities.DES;
  const dexMod = calcAbilityModifier(des?.value ?? 0, des?.overrideModifier);
  const alertBonus = options?.alertFeat ? options.profBonus || 0 : 0;
  const exhPenalty = calcExhaustionD20Penalty(options?.exhaustionLevel);
  return {
    total: dexMod + alertBonus + exhPenalty,
    isOverridden: false,
  };
}

/**
 * Percepção Passiva: 10 + Perícia Percepção (ou ajuste manual)
 */
export function calcPassivePerception(
  skills: SkillDefinition[],
  abilities: Record<AbilityName, AbilityScore>,
  profBonus: number,
  override?: number,
  options?: D20CalcOptions
): { total: number; isOverridden: boolean } {
  if (override !== undefined && !isNaN(override)) {
    return { total: override, isOverridden: true };
  }
  const perception = skills.find((s) => s.id === 'percepcao');
  const percBonus = perception ? calcSkillTotal(perception, abilities, profBonus, options).total : 0;
  return { total: 10 + percBonus, isOverridden: false };
}

/**
 * Soma peso total do inventário (peso * quantidade)
 */
export function calcInventoryTotalWeight(inventory: InventoryItem[]): number {
  const sum = inventory.reduce(
    (acc, item) => acc + Math.max(0, item.weight || 0) * Math.max(0, item.quantity || 0),
    0
  );
  return Math.round(sum * 100) / 100;
}

/**
 * Rola dados com suporte a Normal, Vantagem (2d20↑) e Desvantagem (2d20↓)
 */
export function rollDiceWithMode(
  dieSides = 20,
  mode: RollMode = 'normal'
): { chosen: number; rolls: number[] } {
  const r1 = Math.floor(Math.random() * dieSides) + 1;
  if (dieSides !== 20 || mode === 'normal') {
    return { chosen: r1, rolls: [r1] };
  }
  const r2 = Math.floor(Math.random() * 20) + 1;
  const chosen = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
  return { chosen, rolls: [r1, r2] };
}

/**
 * Executa Descanso Curto (recupera espaços marcados como Pacto/Curto e opcionalmente gasta 1 Dado de Vida)
 */
export function executeShortRest(
  sheet: CharacterSheet,
  options?: { spendHitDie?: boolean }
): { updatedSheet: CharacterSheet; healedFromHitDie: number; spentDieRoll?: number } {
  const newSlots = { ...sheet.spellSlots };
  Object.keys(newSlots).forEach((circleKey) => {
    const c = Number(circleKey);
    if (newSlots[c]?.shortRest) {
      newSlots[c] = { ...newSlots[c], used: 0 };
    }
  });

  const hitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 };
  let nextHitDice = { ...hitDice };
  let nextHp = sheet.hpCurrent;
  let healedFromHitDie = 0;
  let spentDieRoll: number | undefined;

  if (options?.spendHitDie && hitDice.total > hitDice.used) {
    spentDieRoll = Math.floor(Math.random() * hitDice.die) + 1;
    const conMod = calcAbilityModifier(sheet.abilities.CON?.value ?? 0, sheet.abilities.CON?.overrideModifier);
    healedFromHitDie = Math.max(1, spentDieRoll + conMod);
    nextHp = applyHealingRule(sheet.hpCurrent, sheet.hpMax, healedFromHitDie);
    nextHitDice = { ...hitDice, used: hitDice.used + 1 };
  }

  return {
    updatedSheet: {
      ...sheet,
      hpCurrent: nextHp,
      hitDice: nextHitDice,
      deathSaves: nextHp > 0 ? { successes: 0, failures: 0 } : sheet.deathSaves,
      spellSlots: newSlots,
      updatedAt: Date.now(),
    },
    healedFromHitDie,
    spentDieRoll,
  };
}

/**
 * Executa Descanso Longo (Long Rest 2024): restaura PV, espaços de magia, testes de morte, metade dos Dados de Vida e reduz Exaustão em 1 nível
 */
export function executeLongRest(sheet: CharacterSheet): CharacterSheet {
  const newSlots = { ...sheet.spellSlots };
  Object.keys(newSlots).forEach((circleKey) => {
    const c = Number(circleKey);
    newSlots[c] = {
      ...newSlots[c],
      used: 0,
    };
  });

  const currentHitDice = sheet.hitDice || { total: sheet.profile.level || 0, used: 0, die: 8 };
  const recovered = currentHitDice.total > 0 ? Math.max(1, Math.floor(currentHitDice.total / 2)) : 0;
  const nextExhaustion = Math.max(0, (sheet.exhaustionLevel || 0) - 1);

  return {
    ...sheet,
    hpCurrent: sheet.hpMax,
    hitDice: {
      ...currentHitDice,
      used: Math.max(0, currentHitDice.used - recovered),
    },
    deathSaves: { successes: 0, failures: 0 },
    exhaustionLevel: nextExhaustion,
    spellSlots: newSlots,
    updatedAt: Date.now(),
  };
}

/**
 * Calcula CA base automática pela fórmula selecionada (regras D&D 5.5e 2024)
 */
export function calcAutoBaseAC(
  abilities: Record<AbilityName, AbilityScore>,
  formula: AcFormulaType,
  options?: { shieldEquipped?: boolean; armorBaseAc?: number }
): number {
  const dex = calcAbilityModifier(abilities.DES?.value ?? 10, abilities.DES?.overrideModifier);
  const con = calcAbilityModifier(abilities.CON?.value ?? 10, abilities.CON?.overrideModifier);
  const sab = calcAbilityModifier(abilities.SAB?.value ?? 10, abilities.SAB?.overrideModifier);
  const car = calcAbilityModifier(abilities.CAR?.value ?? 10, abilities.CAR?.overrideModifier);
  const shield = options?.shieldEquipped ? 2 : 0;

  switch (formula) {
    case 'unarmored':
      return 10 + dex + shield;
    case 'light':
      return (options?.armorBaseAc || 11) + dex + shield;
    case 'medium':
      return (options?.armorBaseAc || 14) + Math.min(2, dex) + shield;
    case 'heavy':
      return (options?.armorBaseAc || 16) + shield;
    case 'barbarian':
      return 10 + dex + con + shield;
    case 'monk':
      return 10 + dex + sab; // Monge 2024 não usa escudo com Defesa sem Armadura
    case 'draconic':
      return 10 + dex + car + shield; // Feiticeiro Dracônico 2024: 10 + DES + CAR
    default:
      return 10 + dex + shield;
  }
}

/**
 * Calcula PV máximos recomendados pelas regras fixas do PHB 2024
 */
export function calcRecommendedMaxHp(
  className: string,
  level: number,
  conMod: number,
  options?: { toughFeat?: boolean; draconicResilience?: boolean; dwarfToughness?: boolean }
): number {
  const lvl = Math.max(1, Math.min(20, Math.floor(level || 1)));
  const srdClass = findSrdClassByName(className);
  const hitDie = srdClass?.hitDie ?? 8;
  const fixedGain = srdClass?.fixedHpGain ?? 5;

  const lv1Hp = Math.max(1, hitDie + conMod);
  const higherLevelsHp = Math.max(0, lvl - 1) * Math.max(1, fixedGain + conMod);
  let bonus = 0;

  if (options?.toughFeat) bonus += lvl * 2;
  if (options?.dwarfToughness) bonus += lvl;
  if (options?.draconicResilience && lvl >= 3) bonus += 3 + Math.max(0, lvl - 3);

  return Math.max(1, lv1Hp + higherLevelsHp + bonus);
}

/**
 * Constrói os espaços de magia do nível 1..20 (2024: Paladino e Guardião começam no Nível 1; Bruxo usa Pacto)
 */
export function buildSpellSlotsForClassAndLevel(
  className: string,
  level: number
): Record<number, SpellSlotLevel> | null {
  const srdClass = findSrdClassByName(className);
  if (!srdClass || srdClass.casterType === 'none') {
    return null;
  }
  const idx = Math.max(0, Math.min(19, Math.floor((level || 1) - 1)));
  const result: Record<number, SpellSlotLevel> = {};

  for (let c = 1; c <= 9; c++) {
    result[c] = { circle: c, total: 0, used: 0, shortRest: false };
  }

  if (srdClass.casterType === 'pact') {
    const pact = PACT_MAGIC_SLOTS_2024[idx];
    result[pact.circle] = {
      circle: pact.circle,
      total: pact.slots,
      used: 0,
      shortRest: true,
    };
    return result;
  }

  const row =
    srdClass.casterType === 'full' ? FULL_CASTER_SLOTS[idx] : HALF_CASTER_SLOTS_2024[idx];

  for (let c = 1; c <= 9; c++) {
    result[c] = {
      circle: c,
      total: row[c - 1] ?? 0,
      used: 0,
      shortRest: false,
    };
  }
  return result;
}

export function getPreparedSpellsCap(className: string, level: number): number | null {
  const srdClass = findSrdClassByName(className);
  if (!srdClass?.preparedCountByLevel) return null;
  const idx = Math.max(0, Math.min(19, Math.floor((level || 1) - 1)));
  return srdClass.preparedCountByLevel[idx] ?? null;
}

export function calcPointBuySpent(scores: Record<AbilityName, number>): {
  spent: number;
  remaining: number;
  valid: boolean;
} {
  let spent = 0;
  let valid = true;
  (Object.keys(scores) as AbilityName[]).forEach((k) => {
    const val = scores[k];
    if (val < 8 || val > 15 || POINT_BUY_COSTS[val] === undefined) {
      valid = false;
    } else {
      spent += POINT_BUY_COSTS[val];
    }
  });
  return {
    spent,
    remaining: POINT_BUY_BUDGET - spent,
    valid: valid && spent <= POINT_BUY_BUDGET,
  };
}

export function rollFourD6DropLowest(): number[] {
  const rolls: number[] = [];
  for (let i = 0; i < 6; i++) {
    const dice = [1, 2, 3, 4].map(() => Math.floor(Math.random() * 6) + 1);
    dice.sort((a, b) => a - b);
    rolls.push(dice[1] + dice[2] + dice[3]);
  }
  return rolls.sort((a, b) => b - a);
}

export function getLevelForXp(xp: number): number {
  const safeXp = Math.max(0, xp || 0);
  let matched = 1;
  for (let lvl = 1; lvl <= 20; lvl++) {
    if (safeXp >= (XP_BY_LEVEL[lvl] ?? Infinity)) {
      matched = lvl;
    }
  }
  return matched;
}

export function getNextLevelXp(level: number): number | null {
  if (level >= 20) return null;
  return XP_BY_LEVEL[Math.max(2, level + 1)] ?? null;
}

export function calcAttunedCount(inventory: InventoryItem[]): number {
  return inventory.filter((item) => item.attuned).length;
}
