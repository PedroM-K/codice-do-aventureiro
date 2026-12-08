import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AbilityName,
  ActiveTab,
  BalloonTone,
  BookThemeConfig,
  CharacterClassEntry,
  CharacterSheet,
  FeatureActionType,
  FeatureCategory,
  FeatureEffectType,
  FeatureRechargeType,
  HitDiceState,
  MetaStore,
  PageTone,
  SavingThrowEntry,
  SpellSlotLevel,
  StructuredFeature,
} from '../types/dnd';
import { createNewCharacterSheet, DEFAULT_BOOK_THEME } from '../constants/defaultSheet';
import { reconcileAutoFeatures } from '../constants/srd2024Data';

interface GrimoireDB extends DBSchema {
  sheets: {
    key: string;
    value: CharacterSheet;
    indexes: { 'by-updated': number };
  };
  meta: {
    key: string;
    value: MetaStore | string;
  };
}

const DB_NAME = 'dnd_grimoire_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<GrimoireDB>> | null = null;

export function getDatabase(): Promise<IDBPDatabase<GrimoireDB>> {
  if (!dbPromise) {
    dbPromise = openDB<GrimoireDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sheets')) {
          const sheetStore = db.createObjectStore('sheets', { keyPath: 'id' });
          sheetStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

const VALID_TABS: ActiveTab[] = ['profile', 'attributes-skills', 'features', 'spells', 'inventory'];
const ABILITY_KEYS: AbilityName[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const VALID_FEATURE_CATEGORIES: FeatureCategory[] = [
  'class',
  'subclass',
  'species',
  'feat',
  'combat',
  'custom',
];
const VALID_ACTION_TYPES: FeatureActionType[] = ['action', 'bonus', 'reaction', 'passive'];
const VALID_EFFECT_TYPES: FeatureEffectType[] = [
  'heal',
  'damage-self',
  'temp-hp',
  'attack',
  'save-cd',
  'ac-buff',
  'pool-heal',
  'resource',
];
const VALID_RECHARGE_TYPES: FeatureRechargeType[] = [
  'none',
  'short',
  'long',
  'short-one-long-all',
];
const VALID_DIE_SIDES = [0, 4, 6, 8, 10, 12] as const;

const VALID_PAGE_TONES: PageTone[] = ['classic', 'ivory', 'sepia', 'moonlit'];
const VALID_BALLOON_TONES: BalloonTone[] = ['parchment', 'ivory', 'amber', 'slate'];

function normalizeBookTheme(rawTheme: unknown): BookThemeConfig {
  if (!rawTheme || typeof rawTheme !== 'object') {
    return { ...DEFAULT_BOOK_THEME };
  }
  const t = rawTheme as Record<string, unknown>;
  const hexRegex = /^#[0-9a-fA-F]{6}$/;
  return {
    accentColor:
      typeof t.accentColor === 'string' && hexRegex.test(t.accentColor)
        ? t.accentColor
        : DEFAULT_BOOK_THEME.accentColor,
    pageTone: VALID_PAGE_TONES.includes(t.pageTone as PageTone)
      ? (t.pageTone as PageTone)
      : DEFAULT_BOOK_THEME.pageTone,
    balloonTone: VALID_BALLOON_TONES.includes(t.balloonTone as BalloonTone)
      ? (t.balloonTone as BalloonTone)
      : DEFAULT_BOOK_THEME.balloonTone,
  };
}

const VALID_CASTER_TYPES = ['none', 'full', 'half', 'third', 'pact'] as const;

function normalizeClassEntries(rawClasses: unknown): CharacterClassEntry[] | undefined {
  if (!Array.isArray(rawClasses) || rawClasses.length === 0) return undefined;
  const cleaned: CharacterClassEntry[] = [];
  for (let i = 0; i < rawClasses.length; i++) {
    const item = rawClasses[i];
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const className = typeof c.className === 'string' ? c.className.trim() : '';
    if (!className) continue;
    const dieRaw = Number(c.hitDie);
    const hitDie: 6 | 8 | 10 | 12 =
      dieRaw === 6 || dieRaw === 8 || dieRaw === 10 || dieRaw === 12 ? dieRaw : 8;
    const lv =
      typeof c.level === 'number' && !isNaN(c.level)
        ? Math.max(1, Math.min(20, Math.floor(c.level)))
        : 1;
    const casterType = VALID_CASTER_TYPES.includes(
      c.casterType as (typeof VALID_CASTER_TYPES)[number]
    )
      ? (c.casterType as CharacterClassEntry['casterType'])
      : undefined;
    const spellcastingAbility =
      c.spellcastingAbility === 'INT' ||
      c.spellcastingAbility === 'SAB' ||
      c.spellcastingAbility === 'CAR'
        ? c.spellcastingAbility
        : undefined;
    cleaned.push({
      id: typeof c.id === 'string' && c.id ? c.id : `cls_${i}_${Date.now()}`,
      className,
      subclass: typeof c.subclass === 'string' && c.subclass.trim() ? c.subclass.trim() : undefined,
      level: lv,
      hitDie,
      casterType,
      spellcastingAbility,
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeHitDicePools(rawPools: unknown): HitDiceState[] | undefined {
  if (!Array.isArray(rawPools) || rawPools.length === 0) return undefined;
  const cleaned: HitDiceState[] = [];
  for (const item of rawPools) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    const dieRaw = Number(p.die);
    const die: 6 | 8 | 10 | 12 =
      dieRaw === 6 || dieRaw === 8 || dieRaw === 10 || dieRaw === 12 ? dieRaw : 8;
    const total =
      typeof p.total === 'number' && !isNaN(p.total) ? Math.max(0, Math.floor(p.total)) : 0;
    const used =
      typeof p.used === 'number' && !isNaN(p.used)
        ? Math.max(0, Math.min(total, Math.floor(p.used)))
        : 0;
    if (total > 0) cleaned.push({ total, used, die });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeStructuredFeatures(rawFeatures: unknown): StructuredFeature[] {
  if (!Array.isArray(rawFeatures)) return [];
  return rawFeatures
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .map((f, idx) => {
      const diceSidesRaw = Number(f.diceSides);
      const diceSides = VALID_DIE_SIDES.includes(diceSidesRaw as 0 | 4 | 6 | 8 | 10 | 12)
        ? (diceSidesRaw as 0 | 4 | 6 | 8 | 10 | 12)
        : 0;
      const maxUses =
        typeof f.maxUses === 'number' && !isNaN(f.maxUses) ? Math.max(0, Math.floor(f.maxUses)) : 0;
      const currentUses =
        typeof f.currentUses === 'number' && !isNaN(f.currentUses)
          ? Math.max(0, maxUses > 0 ? Math.min(maxUses, Math.floor(f.currentUses)) : Math.floor(f.currentUses))
          : maxUses;
      return {
        id: typeof f.id === 'string' && f.id ? f.id : `feat_${idx}_${Date.now()}`,
        autoKey: typeof f.autoKey === 'string' && f.autoKey ? f.autoKey : undefined,
        userModified: typeof f.userModified === 'boolean' ? f.userModified : undefined,
        category: VALID_FEATURE_CATEGORIES.includes(f.category as FeatureCategory)
          ? (f.category as FeatureCategory)
          : undefined,
        name: typeof f.name === 'string' && f.name ? f.name : `Habilidade ${idx + 1}`,
        source: typeof f.source === 'string' ? f.source : undefined,
        actionType: VALID_ACTION_TYPES.includes(f.actionType as FeatureActionType)
          ? (f.actionType as FeatureActionType)
          : 'action',
        effectType: VALID_EFFECT_TYPES.includes(f.effectType as FeatureEffectType)
          ? (f.effectType as FeatureEffectType)
          : 'resource',
        diceCount:
          typeof f.diceCount === 'number' && !isNaN(f.diceCount)
            ? Math.max(0, Math.min(20, Math.floor(f.diceCount)))
            : 0,
        diceSides,
        abilityMod:
          f.abilityMod === 'none' || ABILITY_KEYS.includes(f.abilityMod as AbilityName)
            ? (f.abilityMod as AbilityName | 'none')
            : 'none',
        flatBonus:
          typeof f.flatBonus === 'number' && !isNaN(f.flatBonus) ? Math.floor(f.flatBonus) : 0,
        addLevel: Boolean(f.addLevel),
        addProficiency: Boolean(f.addProficiency),
        saveTargetAbility: ABILITY_KEYS.includes(f.saveTargetAbility as AbilityName)
          ? (f.saveTargetAbility as AbilityName)
          : undefined,
        saveDcBonus:
          typeof f.saveDcBonus === 'number' && !isNaN(f.saveDcBonus)
            ? Math.floor(f.saveDcBonus)
            : undefined,
        damageType: typeof f.damageType === 'string' && f.damageType.trim() ? f.damageType : undefined,
        acBonusValue:
          typeof f.acBonusValue === 'number' && !isNaN(f.acBonusValue)
            ? Math.floor(f.acBonusValue)
            : undefined,
        acBuffActive: Boolean(f.acBuffActive),
        maxUses,
        currentUses,
        recharge: VALID_RECHARGE_TYPES.includes(f.recharge as FeatureRechargeType)
          ? (f.recharge as FeatureRechargeType)
          : 'long',
        description: typeof f.description === 'string' ? f.description : '',
      };
    });
}

/**
 * Normaliza fichas antigas ou importadas contra o esquema atual para evitar erros de runtime
 * caso algum campo opcional ou aninhado esteja ausente no JSON.
 */
export function normalizeCharacterSheet(
  raw: Record<string, unknown>,
  options?: { preserveId?: boolean }
): CharacterSheet {
  const base = createNewCharacterSheet('');

  const rawId = typeof raw.id === 'string' && raw.id.trim() ? raw.id : base.id;
  const rawProfile = (raw.profile && typeof raw.profile === 'object' ? raw.profile : {}) as Record<
    string,
    unknown
  >;
  const rawAbilities = (raw.abilities && typeof raw.abilities === 'object'
    ? raw.abilities
    : {}) as Record<string, Record<string, unknown>>;
  const rawSaves = (raw.savingThrows && typeof raw.savingThrows === 'object'
    ? raw.savingThrows
    : {}) as Record<string, Partial<SavingThrowEntry>>;
  const rawSlots = (raw.spellSlots && typeof raw.spellSlots === 'object'
    ? raw.spellSlots
    : {}) as Record<string, Partial<SpellSlotLevel>>;
  const rawCurrencies = (raw.currencies && typeof raw.currencies === 'object'
    ? raw.currencies
    : {}) as Record<string, unknown>;
  const rawHitDice = (raw.hitDice && typeof raw.hitDice === 'object'
    ? raw.hitDice
    : {}) as Record<string, unknown>;
  const rawDeathSaves = (raw.deathSaves && typeof raw.deathSaves === 'object'
    ? raw.deathSaves
    : {}) as Record<string, unknown>;

  const abilities = { ...base.abilities };
  for (const key of ABILITY_KEYS) {
    const src = rawAbilities[key] || {};
    abilities[key] = {
      ...base.abilities[key],
      value: typeof src.value === 'number' && !isNaN(src.value) ? src.value : 0,
      overrideModifier:
        typeof src.overrideModifier === 'number' && !isNaN(src.overrideModifier)
          ? src.overrideModifier
          : undefined,
    };
  }

  const savingThrows = { ...base.savingThrows! };
  for (const key of ABILITY_KEYS) {
    const src = rawSaves[key];
    savingThrows[key] = {
      proficient: Boolean(src?.proficient),
      override:
        typeof src?.override === 'number' && !isNaN(src.override) ? src.override : undefined,
    };
  }

  const spellSlots = { ...base.spellSlots };
  for (let c = 1; c <= 9; c++) {
    const src = rawSlots[String(c)] || rawSlots[c as unknown as string];
    const total = typeof src?.total === 'number' && !isNaN(src.total) ? Math.max(0, src.total) : 0;
    const used =
      typeof src?.used === 'number' && !isNaN(src.used) ? Math.max(0, Math.min(total, src.used)) : 0;
    spellSlots[c] = {
      circle: c,
      total,
      used,
      shortRest: Boolean(src?.shortRest),
    };
  }

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : base.skills;
  const skills = rawSkills.map((sk, idx) => {
    const s = (sk && typeof sk === 'object' ? sk : {}) as Record<string, unknown>;
    const ability = ABILITY_KEYS.includes(s.ability as AbilityName)
      ? (s.ability as AbilityName)
      : base.skills[idx]?.ability || 'FOR';
    const prof =
      s.proficiency === 'proficient' || s.proficiency === 'expert' ? s.proficiency : 'none';
    return {
      id: typeof s.id === 'string' && s.id ? s.id : base.skills[idx]?.id || `skill_${idx}`,
      name: typeof s.name === 'string' && s.name ? s.name : base.skills[idx]?.name || `Perícia ${idx + 1}`,
      ability,
      proficiency: prof as 'none' | 'proficient' | 'expert',
      extraBonus: typeof s.extraBonus === 'number' && !isNaN(s.extraBonus) ? s.extraBonus : 0,
      overrideTotal:
        typeof s.overrideTotal === 'number' && !isNaN(s.overrideTotal)
          ? s.overrideTotal
          : undefined,
    };
  });

  const dieSize = rawHitDice.die;
  const hasExplicitDie =
    dieSize === 6 || dieSize === 8 || dieSize === 10 || dieSize === 12;
  const validDie: 6 | 8 | 10 | 12 = hasExplicitDie ? dieSize : 8;
  const hdTotal =
    typeof rawHitDice.total === 'number' && !isNaN(rawHitDice.total)
      ? Math.max(0, rawHitDice.total)
      : 0;
  const hdUsed =
    typeof rawHitDice.used === 'number' && !isNaN(rawHitDice.used)
      ? Math.max(0, Math.min(hdTotal, rawHitDice.used))
      : 0;
  const normalizedHitDice =
    raw.hitDice && typeof raw.hitDice === 'object' && (hdTotal > 0 || hasExplicitDie)
      ? { total: hdTotal, used: hdUsed, die: validDie }
      : undefined;

  return {
    ...base,
    id: options?.preserveId ? rawId : base.id,
    schemaVersion: 1,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : base.createdAt,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    profile: {
      name: typeof rawProfile.name === 'string' ? rawProfile.name : '',
      characterClass: typeof rawProfile.characterClass === 'string' ? rawProfile.characterClass : '',
      subclass: typeof rawProfile.subclass === 'string' ? rawProfile.subclass : undefined,
      classes: normalizeClassEntries(rawProfile.classes),
      race: typeof rawProfile.race === 'string' ? rawProfile.race : '',
      level: typeof rawProfile.level === 'number' && !isNaN(rawProfile.level) ? rawProfile.level : 0,
      xp: typeof rawProfile.xp === 'number' && !isNaN(rawProfile.xp) ? Math.max(0, rawProfile.xp) : undefined,
      age: typeof rawProfile.age === 'string' ? rawProfile.age : '',
      height: typeof rawProfile.height === 'string' ? rawProfile.height : '',
      appearance: typeof rawProfile.appearance === 'string' ? rawProfile.appearance : '',
      background: typeof rawProfile.background === 'string' ? rawProfile.background : '',
      originFeat: typeof rawProfile.originFeat === 'string' ? rawProfile.originFeat : undefined,
      feats: Array.isArray(rawProfile.feats)
        ? rawProfile.feats.filter((f): f is string => typeof f === 'string')
        : undefined,
      weaponMasteries: Array.isArray(rawProfile.weaponMasteries)
        ? rawProfile.weaponMasteries.filter((m): m is string => typeof m === 'string')
        : undefined,
      backstory: typeof rawProfile.backstory === 'string' ? rawProfile.backstory : '',
      notes: typeof rawProfile.notes === 'string' ? rawProfile.notes : '',
      portrait: typeof rawProfile.portrait === 'string' ? rawProfile.portrait : null,
    },
    overrideProficiencyBonus:
      typeof raw.overrideProficiencyBonus === 'number' && !isNaN(raw.overrideProficiencyBonus)
        ? raw.overrideProficiencyBonus
        : undefined,
    abilities,
    savingThrows,
    skills,
    initiativeOverride:
      typeof raw.initiativeOverride === 'number' && !isNaN(raw.initiativeOverride)
        ? raw.initiativeOverride
        : undefined,
    speed: typeof raw.speed === 'string' ? raw.speed : '',
    passivePerceptionOverride:
      typeof raw.passivePerceptionOverride === 'number' && !isNaN(raw.passivePerceptionOverride)
        ? raw.passivePerceptionOverride
        : undefined,
    hpCurrent: typeof raw.hpCurrent === 'number' && !isNaN(raw.hpCurrent) ? Math.max(0, raw.hpCurrent) : 0,
    hpMax: typeof raw.hpMax === 'number' && !isNaN(raw.hpMax) ? Math.max(0, raw.hpMax) : 0,
    tempHpActive: Boolean(raw.tempHpActive),
    tempHpCurrent:
      typeof raw.tempHpCurrent === 'number' && !isNaN(raw.tempHpCurrent)
        ? Math.max(0, raw.tempHpCurrent)
        : 0,
    hitDice: normalizedHitDice,
    hitDicePools: normalizeHitDicePools(raw.hitDicePools),
    deathSaves: {
      successes:
        typeof rawDeathSaves.successes === 'number'
          ? Math.max(0, Math.min(3, rawDeathSaves.successes))
          : 0,
      failures:
        typeof rawDeathSaves.failures === 'number'
          ? Math.max(0, Math.min(3, rawDeathSaves.failures))
          : 0,
    },
    exhaustionLevel:
      typeof raw.exhaustionLevel === 'number' && !isNaN(raw.exhaustionLevel)
        ? Math.max(0, Math.min(6, Math.floor(raw.exhaustionLevel)))
        : 0,
    heroicInspiration: Boolean(raw.heroicInspiration),
    acBase: typeof raw.acBase === 'number' && !isNaN(raw.acBase) ? Math.max(0, raw.acBase) : 0,
    acFormula:
      raw.acFormula === 'custom' ||
      raw.acFormula === 'unarmored' ||
      raw.acFormula === 'light' ||
      raw.acFormula === 'medium' ||
      raw.acFormula === 'heavy' ||
      raw.acFormula === 'barbarian' ||
      raw.acFormula === 'monk' ||
      raw.acFormula === 'draconic'
        ? raw.acFormula
        : undefined,
    shieldEquipped: Boolean(raw.shieldEquipped),
    heavyArmorMinStr:
      typeof raw.heavyArmorMinStr === 'number' && !isNaN(raw.heavyArmorMinStr)
        ? raw.heavyArmorMinStr
        : undefined,
    acBonuses: Array.isArray(raw.acBonuses)
      ? raw.acBonuses.filter((b) => b && typeof b === 'object')
      : [],
    overrideAc:
      typeof raw.overrideAc === 'number' && !isNaN(raw.overrideAc) ? raw.overrideAc : undefined,
    spellcastingAbility:
      raw.spellcastingAbility === 'INT' ||
      raw.spellcastingAbility === 'SAB' ||
      raw.spellcastingAbility === 'CAR'
        ? raw.spellcastingAbility
        : '',
    overrideSpellSaveDc:
      typeof raw.overrideSpellSaveDc === 'number' && !isNaN(raw.overrideSpellSaveDc)
        ? raw.overrideSpellSaveDc
        : undefined,
    overrideSpellAttackMod:
      typeof raw.overrideSpellAttackMod === 'number' && !isNaN(raw.overrideSpellAttackMod)
        ? raw.overrideSpellAttackMod
        : undefined,
    concentratingOn:
      typeof raw.concentratingOn === 'string' && raw.concentratingOn.trim()
        ? raw.concentratingOn
        : undefined,
    spellSlots,
    spells: Array.isArray(raw.spells)
      ? raw.spells.filter((sp) => sp && typeof sp === 'object')
      : [],
    inventory: Array.isArray(raw.inventory)
      ? raw.inventory.filter((it) => it && typeof it === 'object')
      : [],
    currencies: {
      po: typeof rawCurrencies.po === 'number' && !isNaN(rawCurrencies.po) ? Math.max(0, rawCurrencies.po) : 0,
      pp: typeof rawCurrencies.pp === 'number' && !isNaN(rawCurrencies.pp) ? Math.max(0, rawCurrencies.pp) : 0,
      pc: typeof rawCurrencies.pc === 'number' && !isNaN(rawCurrencies.pc) ? Math.max(0, rawCurrencies.pc) : 0,
    },
    conditions: Array.isArray(raw.conditions)
      ? raw.conditions.filter((c): c is string => typeof c === 'string')
      : [],
    features: normalizeStructuredFeatures(raw.features),
    dismissedAutoFeatureIds: Array.isArray(raw.dismissedAutoFeatureIds)
      ? raw.dismissedAutoFeatureIds.filter((id): id is string => typeof id === 'string')
      : undefined,
    bookTheme: normalizeBookTheme(raw.bookTheme),
  };
}

export async function initStorage(): Promise<{
  sheets: CharacterSheet[];
  activeSheetId: string;
  theme: 'editorial-light' | 'gothic-dark';
  activeTab: ActiveTab;
}> {
  const db = await getDatabase();
  const rawSheets = await db.getAll('sheets');
  const meta = (await db.get('meta', 'global_meta')) as MetaStore | undefined;

  let activeSheetId = meta?.activeSheetId;
  const theme = meta?.theme || 'editorial-light';
  const savedTab = meta?.activeTab && VALID_TABS.includes(meta.activeTab) ? meta.activeTab : undefined;

  // Remove qualquer ficha remanescente do mock anterior de Valerius e normaliza fichas existentes
  let allSheets: CharacterSheet[] = [];
  for (const raw of rawSheets) {
    if (raw?.profile?.name === 'Valerius Ashthorne') {
      await db.delete('sheets', raw.id);
      continue;
    }
    const normalized = reconcileAutoFeatures(
      normalizeCharacterSheet(raw as unknown as Record<string, unknown>, {
        preserveId: true,
      })
    );
    if (
      normalized.abilities.FOR.value === 0 &&
      normalized.hpMax === 0 &&
      !normalized.profile.name &&
      normalized.profile.level !== 0
    ) {
      normalized.profile.level = 0;
    }
    allSheets.push(normalized);
  }

  if (allSheets.length === 0) {
    const blankSheet = createNewCharacterSheet('');
    await db.put('sheets', blankSheet);
    activeSheetId = blankSheet.id;
    const initialTab: ActiveTab = savedTab || 'profile';
    await db.put('meta', { activeSheetId, theme, activeTab: initialTab }, 'global_meta');
    return {
      sheets: [blankSheet],
      activeSheetId,
      theme,
      activeTab: initialTab,
    };
  }

  if (!activeSheetId || !allSheets.some((s) => s.id === activeSheetId)) {
    activeSheetId = allSheets[0].id;
    await db.put(
      'meta',
      { activeSheetId, theme, activeTab: savedTab || 'profile' },
      'global_meta'
    );
  }

  allSheets.sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    sheets: allSheets,
    activeSheetId,
    theme,
    activeTab: savedTab || 'profile',
  };
}

export async function saveSheetToDB(sheet: CharacterSheet): Promise<void> {
  const db = await getDatabase();
  const toSave: CharacterSheet = {
    ...sheet,
    updatedAt: Date.now(),
  };
  await db.put('sheets', toSave);
}

export async function deleteSheetFromDB(id: string): Promise<void> {
  const db = await getDatabase();
  await db.delete('sheets', id);
}

export async function saveMetaToDB(meta: MetaStore): Promise<void> {
  const db = await getDatabase();
  await db.put('meta', meta, 'global_meta');
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDatabase();
  await Promise.all([db.clear('sheets'), db.clear('meta')]);
  try {
    window.localStorage?.clear();
    window.sessionStorage?.clear();
  } catch {
    // Ignora caso o navegador bloqueie acesso ao storage secundário
  }
}

export function validateImportedSheet(data: unknown): CharacterSheet {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Arquivo JSON inválido: não é um objeto de ficha.');
  }

  const s = data as Record<string, unknown>;

  if (!s.profile || typeof s.profile !== 'object') {
    throw new Error('Formato inválido: perfil do personagem ausente.');
  }

  if (!s.abilities || typeof s.abilities !== 'object') {
    throw new Error('Formato inválido: atributos do personagem ausentes.');
  }

  if (!Array.isArray(s.skills)) {
    throw new Error('Formato inválido: lista de perícias ausente.');
  }

  // Gera novo ID único ao importar caso já exista outra ficha igual no armazenamento
  return normalizeCharacterSheet(
    {
      ...s,
      updatedAt: Date.now(),
    },
    { preserveId: false }
  );
}
