export type AbilityName = 'FOR' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR';

export interface AbilityScore {
  name: AbilityName;
  label: string; // ex: "Força", "Destreza"
  value: number; // ex: 15
  overrideModifier?: number; // Override manual opcional
}

export type SkillProficiencyLevel = 'none' | 'proficient' | 'expert';

export interface SkillDefinition {
  id: string;
  name: string;
  ability: AbilityName;
  proficiency: SkillProficiencyLevel;
  extraBonus: number;
  overrideTotal?: number;
}

export interface ACBonus {
  id: string;
  name: string;
  value: number;
  active: boolean;
}

export interface SpellSlotLevel {
  circle: number; // 1 a 9
  total: number;
  used: number;
  shortRest?: boolean; // Recupera também em Descanso Curto (ex: Magia de Pacto)
}

export interface SavingThrowEntry {
  proficient: boolean;
  override?: number;
}

export interface HitDiceState {
  total: number;
  used: number;
  die: 6 | 8 | 10 | 12;
}

export interface DeathSavesState {
  successes: number;
  failures: number;
}

export interface Spell {
  id: string;
  name: string;
  level: number; // 0 = Truque, 1 a 9
  school?: string;
  castingTime: string;
  range: string;
  duration: string;
  components?: string;
  concentration?: boolean;
  description: string;
  prepared: boolean;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  equipped: boolean;
  attuned?: boolean;
  description: string;
  category?: string;
  weight?: number;
  weaponMastery?: string;
  weaponDamage?: string;
  armorBaseAc?: number;
  armorCategory?: 'light' | 'medium' | 'heavy' | 'shield';
  armorMinStr?: number;
}

export interface Currencies {
  po: number; // Peças de Ouro
  pp: number; // Peças de Prata
  pc: number; // Peças de Cobre
}

export type AcFormulaType =
  | 'custom'
  | 'unarmored'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'barbarian'
  | 'monk'
  | 'draconic';

export interface CharacterClassEntry {
  id: string;
  className: string;
  subclass?: string;
  level: number;
  hitDie: 6 | 8 | 10 | 12;
  casterType?: 'none' | 'full' | 'half' | 'third' | 'pact';
  spellcastingAbility?: 'INT' | 'SAB' | 'CAR';
}

export interface CharacterProfile {
  name: string;
  characterClass: string;
  subclass?: string;
  classes?: CharacterClassEntry[];
  race: string;
  level: number;
  xp?: number;
  age: string;
  height: string;
  appearance: string;
  background: string;
  originFeat?: string;
  feats?: string[];
  weaponMasteries?: string[];
  backstory: string;
  notes?: string;
  portrait: string | null; // Base64 data URL
}

export interface CharacterSheet {
  id: string;
  schemaVersion: number; // 1
  createdAt: number;
  updatedAt: number;

  profile: CharacterProfile;

  // Bônus de proficiência
  overrideProficiencyBonus?: number;

  // Atributos e Salvaguardas
  abilities: Record<AbilityName, AbilityScore>;
  savingThrows?: Record<AbilityName, SavingThrowEntry>;

  // Perícias e Combate
  skills: SkillDefinition[];
  initiativeOverride?: number;
  speed?: string;
  passivePerceptionOverride?: number;

  // Pontos de Vida, Dados de Vida, Exaustão e Inspiração (SRD 5.2)
  hpCurrent: number;
  hpMax: number;
  tempHpActive: boolean;
  tempHpCurrent: number;
  hitDice?: HitDiceState;
  hitDicePools?: HitDiceState[];
  deathSaves?: DeathSavesState;
  exhaustionLevel?: number;
  heroicInspiration?: boolean;

  // Classe de Armadura
  acBase: number;
  acFormula?: AcFormulaType;
  shieldEquipped?: boolean;
  heavyArmorMinStr?: number;
  acBonuses: ACBonus[];
  overrideAc?: number;

  // Magia e Conjuração
  spellcastingAbility: AbilityName | '';
  overrideSpellSaveDc?: number;
  overrideSpellAttackMod?: number;
  concentratingOn?: string;
  spellSlots: Record<number, SpellSlotLevel>;
  spells: Spell[];

  // Inventário e Riquezas
  inventory: InventoryItem[];
  currencies: Currencies;

  // Habilidades, Ações Estruturadas & Personalização Visual do Grimório
  conditions?: string[];
  features?: StructuredFeature[];
  dismissedAutoFeatureIds?: string[];
  bookTheme?: BookThemeConfig;
}

export type PageTone = 'classic' | 'ivory' | 'sepia' | 'moonlit';
export type BalloonTone = 'parchment' | 'ivory' | 'amber' | 'slate';

export interface BookThemeConfig {
  accentColor: string;
  pageTone: PageTone;
  balloonTone: BalloonTone;
}

export type FeatureEffectType =
  | 'heal'
  | 'damage-self'
  | 'temp-hp'
  | 'attack'
  | 'save-cd'
  | 'ac-buff'
  | 'pool-heal'
  | 'resource';

export type FeatureActionType = 'action' | 'bonus' | 'reaction' | 'passive';

export type FeatureRechargeType = 'none' | 'short' | 'long' | 'short-one-long-all';

export type FeatureCategory = 'class' | 'subclass' | 'species' | 'feat' | 'combat' | 'custom';

export interface StructuredFeature {
  id: string;
  autoKey?: string;
  userModified?: boolean;
  category?: FeatureCategory;
  name: string;
  source?: string;
  actionType: FeatureActionType;
  effectType: FeatureEffectType;
  diceCount: number;
  diceSides: 0 | 4 | 6 | 8 | 10 | 12;
  abilityMod?: AbilityName | 'none';
  flatBonus: number;
  addLevel?: boolean;
  addProficiency?: boolean;
  saveTargetAbility?: AbilityName;
  saveDcBonus?: number;
  damageType?: string;
  acBonusValue?: number;
  acBuffActive?: boolean;
  maxUses: number;
  currentUses: number;
  recharge: FeatureRechargeType;
  description: string;
}

export type ThemeMode = 'editorial-light' | 'gothic-dark';
export type ActiveTab = 'profile' | 'attributes-skills' | 'features' | 'spells' | 'inventory';

export interface MetaStore {
  activeSheetId: string;
  theme: ThemeMode;
  activeTab?: ActiveTab;
}

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export interface RollDamageSummary {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  isCritical?: boolean;
}

export interface RollResult {
  id: string;
  skillName: string;
  abilityName: AbilityName | 'DADO';
  naturalRoll: number; // Dado escolhido (1-20 ou 1-dieSides)
  rolls?: number[]; // Todos os dados rolados (ex: [18, 7] em vantagem)
  dieSides?: number; // 20 por padrão; ou 4, 6, 8, 10, 12, 100
  mode?: RollMode;
  rollKind?:
    | 'skill'
    | 'ability'
    | 'saving-throw'
    | 'initiative'
    | 'dice'
    | 'feature-attack'
    | 'feature-save';
  modifier: number;
  total: number;
  isNat20: boolean;
  isNat1: boolean;
  saveDc?: number;
  saveTargetAbility?: AbilityName;
  damageType?: string;
  damageRoll?: RollDamageSummary;
  timestamp: number;
}
