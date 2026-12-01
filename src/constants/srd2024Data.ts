import type { AbilityName, AcFormulaType } from '../types/dnd';

export const SRD_52_SOURCE_URL = 'https://www.dndbeyond.com/srd';
export const CC_BY_40_URL = 'https://creativecommons.org/licenses/by/4.0/legalcode';
export const SRD_52_ATTRIBUTION =
  'Este trabalho inclui material adaptado do System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, disponível em https://www.dndbeyond.com/srd, licenciado sob a Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode). Projeto independente, sem afiliação ou endosso da Wizards of the Coast.';

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

export const POINT_BUY_BUDGET = 27;

export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

/** Tabela de XP para Níveis 1..20 (regras 5e/2024) */
export const XP_BY_LEVEL: Record<number, number> = {
  1: 0,
  2: 300,
  3: 900,
  4: 2700,
  5: 6500,
  6: 14000,
  7: 23000,
  8: 34000,
  9: 48000,
  10: 64000,
  11: 85000,
  12: 100000,
  13: 120000,
  14: 140000,
  15: 165000,
  16: 195000,
  17: 225000,
  18: 265000,
  19: 305000,
  20: 355000,
};

export type CasterProgressionType = 'none' | 'full' | 'half' | 'pact';

export interface SrdClassDefinition {
  id: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  fixedHpGain: number; // + CON por nível após o 1º
  primaryAbilities: AbilityName[];
  standardArrayMap: Record<AbilityName, number>;
  savingThrows: [AbilityName, AbilityName];
  skillCount: number;
  skillChoices: string[] | 'any';
  defaultAcFormula: AcFormulaType;
  defaultArmorName?: string;
  defaultShield: boolean;
  casterType: CasterProgressionType;
  spellcastingAbility: AbilityName;
  srdSubclass: string;
  weaponMasteriesAtLv1: number;
  jackOfAllTradesFromLv?: number;
  armorTrainingLabel: string;
  startingGoldPo: number;
  startingWeapons: string[];
  preparedCountByLevel?: number[]; // índice 0 = nível 1
}

const FULL_CASTER_PREPARED_22 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const WIZARD_PREPARED_25 = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25];
const SORCERER_PREPARED_22 = [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const HALF_CASTER_PREPARED_15 = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
const WARLOCK_PREPARED_15 = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];

/** As 12 classes do SRD 5.2 (regras 2024) */
export const SRD_CLASSES: SrdClassDefinition[] = [
  {
    id: 'barbaro',
    name: 'Bárbaro',
    hitDie: 12,
    fixedHpGain: 7,
    primaryAbilities: ['FOR'],
    standardArrayMap: { FOR: 15, DES: 13, CON: 14, INT: 10, SAB: 12, CAR: 8 },
    savingThrows: ['FOR', 'CON'],
    skillCount: 2,
    skillChoices: ['atletismo', 'intimidacao', 'lidar_com_animais', 'natureza', 'percepcao', 'sobrevivencia'],
    defaultAcFormula: 'barbarian',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'CON',
    srdSubclass: 'Trilha do Furioso',
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 15,
    startingWeapons: ['Machado Grande', 'Machadinha'],
  },
  {
    id: 'bardo',
    name: 'Bardo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 8, DES: 14, CON: 12, INT: 13, SAB: 10, CAR: 15 },
    savingThrows: ['DES', 'CAR'],
    skillCount: 3,
    skillChoices: 'any',
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Colégio do Conhecimento',
    weaponMasteriesAtLv1: 0,
    jackOfAllTradesFromLv: 2,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 19,
    startingWeapons: ['Adaga'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'bruxo',
    name: 'Bruxo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 8, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 15 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'enganacao', 'historia', 'intimidacao', 'investigacao', 'natureza', 'religiao'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'pact',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Patrono Ínfero',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 15,
    startingWeapons: ['Foice', 'Adaga'],
    preparedCountByLevel: WARLOCK_PREPARED_15,
  },
  {
    id: 'clerigo',
    name: 'Clérigo',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['SAB'],
    standardArrayMap: { FOR: 14, DES: 8, CON: 13, INT: 10, SAB: 15, CAR: 12 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['historia', 'intuicao', 'medicina', 'persuasao', 'religiao'],
    defaultAcFormula: 'medium',
    defaultArmorName: 'Cota de Malha Parcial',
    defaultShield: true,
    casterType: 'full',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Domínio da Vida',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 7,
    startingWeapons: ['Maça'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'druida',
    name: 'Druida',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['SAB'],
    standardArrayMap: { FOR: 8, DES: 12, CON: 14, INT: 13, SAB: 15, CAR: 10 },
    savingThrows: ['INT', 'SAB'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'lidar_com_animais', 'intuicao', 'medicina', 'natureza', 'percepcao', 'religiao', 'sobrevivencia'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: true,
    casterType: 'full',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Círculo da Terra',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Armaduras Leves e Escudos',
    startingGoldPo: 9,
    startingWeapons: ['Cajado'],
    preparedCountByLevel: FULL_CASTER_PREPARED_22,
  },
  {
    id: 'feiticeiro',
    name: 'Feiticeiro',
    hitDie: 6,
    fixedHpGain: 4,
    primaryAbilities: ['CAR'],
    standardArrayMap: { FOR: 10, DES: 13, CON: 14, INT: 8, SAB: 12, CAR: 15 },
    savingThrows: ['CON', 'CAR'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'enganacao', 'intimidacao', 'intuicao', 'persuasao', 'religiao'],
    defaultAcFormula: 'unarmored',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Feitiçaria Dracônica',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma',
    startingGoldPo: 28,
    startingWeapons: ['Lança', 'Adaga'],
    preparedCountByLevel: SORCERER_PREPARED_22,
  },
  {
    id: 'guardiao',
    name: 'Guardião',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['DES', 'SAB'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 8, SAB: 14, CAR: 10 },
    savingThrows: ['FOR', 'DES'],
    skillCount: 3,
    skillChoices: ['atletismo', 'furtividade', 'intuicao', 'investigacao', 'lidar_com_animais', 'natureza', 'percepcao', 'sobrevivencia'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Couro Batido',
    defaultShield: false,
    casterType: 'half',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Caçador',
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias e Escudos',
    startingGoldPo: 7,
    startingWeapons: ['Arco Longo', 'Espada Curta', 'Cimitarra'],
    preparedCountByLevel: HALF_CASTER_PREPARED_15,
  },
  {
    id: 'guerreiro',
    name: 'Guerreiro',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['FOR', 'DES'],
    standardArrayMap: { FOR: 15, DES: 14, CON: 13, INT: 8, SAB: 10, CAR: 12 },
    savingThrows: ['FOR', 'CON'],
    skillCount: 2,
    skillChoices: ['acrobacia', 'atletismo', 'historia', 'intimidacao', 'intuicao', 'lidar_com_animais', 'percepcao', 'persuasao', 'sobrevivencia'],
    defaultAcFormula: 'heavy',
    defaultArmorName: 'Cota de Malha',
    defaultShield: true,
    casterType: 'none',
    spellcastingAbility: 'INT',
    srdSubclass: 'Campeão',
    weaponMasteriesAtLv1: 3,
    armorTrainingLabel: 'Leves, Médias, Pesadas e Escudos',
    startingGoldPo: 4,
    startingWeapons: ['Espada Longa', 'Espada Grande', 'Azagaia'],
  },
  {
    id: 'ladino',
    name: 'Ladino',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['DES'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 14, SAB: 10, CAR: 8 },
    savingThrows: ['DES', 'INT'],
    skillCount: 4,
    skillChoices: ['acrobacia', 'atletismo', 'enganacao', 'furtividade', 'intimidacao', 'intuicao', 'investigacao', 'percepcao', 'persuasao', 'prestidigitacao'],
    defaultAcFormula: 'light',
    defaultArmorName: 'Armadura de Couro',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'INT',
    srdSubclass: 'Ladrão',
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Armaduras Leves',
    startingGoldPo: 8,
    startingWeapons: ['Espada Curta', 'Adaga', 'Arco Curto'],
  },
  {
    id: 'mago',
    name: 'Mago',
    hitDie: 6,
    fixedHpGain: 4,
    primaryAbilities: ['INT'],
    standardArrayMap: { FOR: 8, DES: 12, CON: 13, INT: 15, SAB: 14, CAR: 10 },
    savingThrows: ['INT', 'SAB'],
    skillCount: 2,
    skillChoices: ['arcanismo', 'historia', 'intuicao', 'investigacao', 'medicina', 'natureza', 'religiao'],
    defaultAcFormula: 'unarmored',
    defaultShield: false,
    casterType: 'full',
    spellcastingAbility: 'INT',
    srdSubclass: 'Evocador',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma',
    startingGoldPo: 5,
    startingWeapons: ['Cajado', 'Adaga'],
    preparedCountByLevel: WIZARD_PREPARED_25,
  },
  {
    id: 'monge',
    name: 'Monge',
    hitDie: 8,
    fixedHpGain: 5,
    primaryAbilities: ['DES', 'SAB'],
    standardArrayMap: { FOR: 12, DES: 15, CON: 13, INT: 10, SAB: 14, CAR: 8 },
    savingThrows: ['FOR', 'DES'],
    skillCount: 2,
    skillChoices: ['acrobacia', 'atletismo', 'furtividade', 'historia', 'intuicao', 'religiao'],
    defaultAcFormula: 'monk',
    defaultShield: false,
    casterType: 'none',
    spellcastingAbility: 'SAB',
    srdSubclass: 'Combatente da Mão Espalmada',
    weaponMasteriesAtLv1: 0,
    armorTrainingLabel: 'Nenhuma (Defesa sem Armadura)',
    startingGoldPo: 11,
    startingWeapons: ['Lança', 'Adaga'],
  },
  {
    id: 'paladino',
    name: 'Paladino',
    hitDie: 10,
    fixedHpGain: 6,
    primaryAbilities: ['FOR', 'CAR'],
    standardArrayMap: { FOR: 15, DES: 10, CON: 13, INT: 8, SAB: 12, CAR: 14 },
    savingThrows: ['SAB', 'CAR'],
    skillCount: 2,
    skillChoices: ['atletismo', 'intimidacao', 'intuicao', 'medicina', 'persuasao', 'religiao'],
    defaultAcFormula: 'heavy',
    defaultArmorName: 'Cota de Malha',
    defaultShield: true,
    casterType: 'half',
    spellcastingAbility: 'CAR',
    srdSubclass: 'Juramento da Devoção',
    weaponMasteriesAtLv1: 2,
    armorTrainingLabel: 'Leves, Médias, Pesadas e Escudos',
    startingGoldPo: 9,
    startingWeapons: ['Espada Longa', 'Azagaia'],
    preparedCountByLevel: HALF_CASTER_PREPARED_15,
  },
];

export interface SrdSpeciesDefinition {
  id: string;
  name: string;
  size: 'Pequeno' | 'Médio';
  speedMeters: number;
  speedLabel: string;
  mechanicalSummary: string;
  bonusHpPerLevel?: number;
  grantsExtraOriginFeat?: boolean;
}

/** As 8 espécies abertas no SRD 5.2 (CC-BY-4.0) */
export const SRD_SPECIES: SrdSpeciesDefinition[] = [
  { id: 'anao', name: 'Anão', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Visão no Escuro 36 m, +1 PV máx/nível, resistência a veneno.', bonusHpPerLevel: 1 },
  { id: 'draconato', name: 'Draconato', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Sopro elemental, resistência ancestral e visão no escuro.' },
  { id: 'elfo', name: 'Elfo', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Linhagem élfica, Percepção, transe 4 h, vantagem contra enfeitiçamento.' },
  { id: 'elfo_silvestre', name: 'Elfo (Silvestre)', size: 'Médio', speedMeters: 10.5, speedLabel: '10,5 m', mechanicalSummary: 'Deslocamento base 10,5 m, magias druídicas e linhagem élfica.' },
  { id: 'golias', name: 'Golias', size: 'Médio', speedMeters: 10.5, speedLabel: '10,5 m', mechanicalSummary: 'Deslocamento 10,5 m, porte poderoso e ancestralidade gigante.' },
  { id: 'humano', name: 'Humano', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Inspiração Heroica diária, +1 perícia e +1 Talento de Origem extra.', grantsExtraOriginFeat: true },
  { id: 'orc', name: 'Orc', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Surto de Adrenalina, Visão no Escuro 36 m e Tolerância Implacável.' },
  { id: 'pequenino', name: 'Pequenino', size: 'Pequeno', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Sorte (rerrola 1 natural no d20), agilidade e bravura.' },
  { id: 'tiefling', name: 'Tiefling', size: 'Médio', speedMeters: 9, speedLabel: '9 m', mechanicalSummary: 'Legado planar com resistência e truque/magia inata.' },
];

export interface SrdBackgroundDefinition {
  id: string;
  name: string;
  allowedAbilities: [AbilityName, AbilityName, AbilityName];
  skills: [string, string];
  originFeat: string;
  startingGoldPo: number;
  summary: string;
}

/** Os 4 Antecedentes de Origem do SRD 5.2 (regras 2024: +2/+1 ou +1/+1/+1 + 2 Perícias + 1 Talento de Origem) */
export const SRD_BACKGROUNDS: SrdBackgroundDefinition[] = [
  {
    id: 'acolito',
    name: 'Acólito',
    allowedAbilities: ['INT', 'SAB', 'CAR'],
    skills: ['intuicao', 'religiao'],
    originFeat: 'Iniciado em Magia (Clérigo)',
    startingGoldPo: 8,
    summary: 'Atributos INT/SAB/CAR · Intuição & Religião · Iniciado em Magia.',
  },
  {
    id: 'criminoso',
    name: 'Criminoso',
    allowedAbilities: ['DES', 'CON', 'INT'],
    skills: ['furtividade', 'prestidigitacao'],
    originFeat: 'Alerta',
    startingGoldPo: 16,
    summary: 'Atributos DES/CON/INT · Furtividade & Prestidigitação · Alerta (+Prof Iniciativa).',
  },
  {
    id: 'sabio',
    name: 'Sábio',
    allowedAbilities: ['CON', 'INT', 'SAB'],
    skills: ['arcanismo', 'historia'],
    originFeat: 'Iniciado em Magia (Mago)',
    startingGoldPo: 8,
    summary: 'Atributos CON/INT/SAB · Arcanismo & História · Iniciado em Magia.',
  },
  {
    id: 'soldado',
    name: 'Soldado',
    allowedAbilities: ['FOR', 'DES', 'CON'],
    skills: ['atletismo', 'intimidacao'],
    originFeat: 'Atacante Selvagem',
    startingGoldPo: 14,
    summary: 'Atributos FOR/DES/CON · Atletismo & Intimidação · Atacante Selvagem.',
  },
];

export const SRD_ORIGIN_FEATS: { name: string; mechanicNote: string }[] = [
  { name: 'Alerta', mechanicNote: 'Soma Bônus de Proficiência à Iniciativa; pode trocar Iniciativa com aliado.' },
  { name: 'Atacante Selvagem', mechanicNote: '1×/turno joga dano de arma duas vezes e escolhe o maior.' },
  { name: 'Habilidoso', mechanicNote: 'Proficiência em qualquer combinação de 3 perícias ou ferramentas.' },
  { name: 'Iniciado em Magia (Clérigo)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
  { name: 'Iniciado em Magia (Druida)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
  { name: 'Iniciado em Magia (Mago)', mechanicNote: '2 truques e 1 magia de 1º círculo (sem espaço 1×/Descanso Longo).' },
];

export interface SrdArmorItem {
  name: string;
  category: 'light' | 'medium' | 'heavy' | 'shield';
  baseAc: number;
  minStr?: number;
  stealthDisadvantage?: boolean;
  weight: number;
}

export const SRD_ARMORS: SrdArmorItem[] = [
  { name: 'Armadura Acolchoada', category: 'light', baseAc: 11, stealthDisadvantage: true, weight: 4 },
  { name: 'Armadura de Couro', category: 'light', baseAc: 11, weight: 5 },
  { name: 'Couro Batido', category: 'light', baseAc: 12, weight: 6.5 },
  { name: 'Gibão de Peles', category: 'medium', baseAc: 12, weight: 6 },
  { name: 'Cota de Malha Parcial', category: 'medium', baseAc: 13, weight: 10 },
  { name: 'Loriga de Escamas', category: 'medium', baseAc: 14, stealthDisadvantage: true, weight: 22 },
  { name: 'Couraça Peitoral', category: 'medium', baseAc: 14, weight: 10 },
  { name: 'Placas Parcial', category: 'medium', baseAc: 15, stealthDisadvantage: true, weight: 20 },
  { name: 'Cota de Anéis', category: 'heavy', baseAc: 14, stealthDisadvantage: true, weight: 20 },
  { name: 'Cota de Malha', category: 'heavy', baseAc: 16, minStr: 13, stealthDisadvantage: true, weight: 27 },
  { name: 'Armadura de Talas', category: 'heavy', baseAc: 17, minStr: 15, stealthDisadvantage: true, weight: 30 },
  { name: 'Placas', category: 'heavy', baseAc: 18, minStr: 15, stealthDisadvantage: true, weight: 32 },
  { name: 'Escudo', category: 'shield', baseAc: 2, weight: 3 },
];

export interface SrdWeaponItem {
  name: string;
  damage: string;
  properties: string;
  mastery: 'Afligir' | 'Ágil' | 'Derrubar' | 'Drenar' | 'Empurrar' | 'Garantido' | 'Lentidão' | 'Trespassar';
  weight: number;
  martial?: boolean;
}

export const SRD_WEAPONS: SrdWeaponItem[] = [
  { name: 'Adaga', damage: '1d4 Perfurante', properties: 'Acuidade, Arremesso (6/18 m), Leve', mastery: 'Ágil', weight: 0.5 },
  { name: 'Azagaia', damage: '1d6 Perfurante', properties: 'Arremesso (9/36 m)', mastery: 'Lentidão', weight: 1 },
  { name: 'Cajado', damage: '1d6 Contundente', properties: 'Versátil (1d8)', mastery: 'Derrubar', weight: 2 },
  { name: 'Clava', damage: '1d4 Contundente', properties: 'Leve', mastery: 'Lentidão', weight: 1 },
  { name: 'Foice', damage: '1d4 Cortante', properties: 'Leve', mastery: 'Ágil', weight: 1 },
  { name: 'Lança', damage: '1d6 Perfurante', properties: 'Arremesso (6/18 m), Versátil (1d8)', mastery: 'Drenar', weight: 1.5 },
  { name: 'Maça', damage: '1d6 Contundente', properties: '—', mastery: 'Drenar', weight: 2 },
  { name: 'Machadinha', damage: '1d6 Cortante', properties: 'Arremesso (6/18 m), Leve', mastery: 'Afligir', weight: 1 },
  { name: 'Arco Curto', damage: '1d6 Perfurante', properties: 'Duas Mãos, Munição (24/96 m)', mastery: 'Afligir', weight: 1 },
  { name: 'Besta Leve', damage: '1d8 Perfurante', properties: 'Duas Mãos, Munição (24/96 m), Recarga', mastery: 'Lentidão', weight: 2.5 },
  { name: 'Alabarda', damage: '1d10 Cortante', properties: 'Duas Mãos, Extensão, Pesada', mastery: 'Trespassar', weight: 3, martial: true },
  { name: 'Cimitarra', damage: '1d6 Cortante', properties: 'Acuidade, Leve', mastery: 'Ágil', weight: 1.5, martial: true },
  { name: 'Espada Curta', damage: '1d6 Perfurante', properties: 'Acuidade, Leve', mastery: 'Afligir', weight: 1, martial: true },
  { name: 'Espada Grande', damage: '2d6 Cortante', properties: 'Duas Mãos, Pesada', mastery: 'Garantido', weight: 3, martial: true },
  { name: 'Espada Longa', damage: '1d8 Cortante', properties: 'Versátil (1d10)', mastery: 'Drenar', weight: 1.5, martial: true },
  { name: 'Machado de Batalha', damage: '1d8 Cortante', properties: 'Versátil (1d10)', mastery: 'Derrubar', weight: 2.5, martial: true },
  { name: 'Machado Grande', damage: '1d12 Cortante', properties: 'Duas Mãos, Pesada', mastery: 'Trespassar', weight: 3.5, martial: true },
  { name: 'Malho', damage: '2d6 Contundente', properties: 'Duas Mãos, Pesada', mastery: 'Derrubar', weight: 5, martial: true },
  { name: 'Martelo de Guerra', damage: '1d8 Contundente', properties: 'Versátil (1d10)', mastery: 'Empurrar', weight: 1, martial: true },
  { name: 'Rapieira', damage: '1d8 Perfurante', properties: 'Acuidade', mastery: 'Afligir', weight: 1, martial: true },
  { name: 'Arco Longo', damage: '1d8 Perfurante', properties: 'Duas Mãos, Munição (45/180 m), Pesada', mastery: 'Lentidão', weight: 1, martial: true },
];

export const WEAPON_MASTERY_SUMMARIES: Record<string, string> = {
  Afligir: 'Dano garante Vantagem no próximo ataque contra o alvo.',
  Ágil: 'Ataque adicional da arma Leve ocorre na própria ação Atacar (1×/turno).',
  Derrubar: 'Alvo faz Salvaguarda de CON ou fica Caído.',
  Drenar: 'Alvo tem Desvantagem no próximo ataque dele até o seu próximo turno.',
  Empurrar: 'Empurra alvo Grande ou menor até 3 m para longe.',
  Garantido: 'Mesmo se errar o ataque, causa dano igual ao mod. do atributo.',
  Lentidão: 'Reduz o deslocamento do alvo atingido em 3 m por 1 turno.',
  Trespassar: 'Permite 1 ataque corpo a corpo em segunda criatura adjacente a até 1,5 m.',
};

/** Espaços de Magia por Círculo (índices 0..8 correspondem aos círculos 1..9) */
export const FULL_CASTER_SLOTS: number[][] = [
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 1
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 2
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 3
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 4
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 5
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 6
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 7
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 8
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 9
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 10
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Nv 11
  [4, 3, 3, 3, 2, 1, 0, 0, 0], // Nv 12
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Nv 13
  [4, 3, 3, 3, 2, 1, 1, 0, 0], // Nv 14
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Nv 15
  [4, 3, 3, 3, 2, 1, 1, 1, 0], // Nv 16
  [4, 3, 3, 3, 2, 1, 1, 1, 1], // Nv 17
  [4, 3, 3, 3, 3, 1, 1, 1, 1], // Nv 18
  [4, 3, 3, 3, 3, 2, 1, 1, 1], // Nv 19
  [4, 3, 3, 3, 3, 2, 2, 1, 1], // Nv 20
];

/** Meio-Conjuradores 2024 (Paladino & Guardião: ganham espaços já no Nível 1) */
export const HALF_CASTER_SLOTS_2024: number[][] = [
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 1
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 2
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 3
  [3, 0, 0, 0, 0, 0, 0, 0, 0], // Nv 4
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 5
  [4, 2, 0, 0, 0, 0, 0, 0, 0], // Nv 6
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 7
  [4, 3, 0, 0, 0, 0, 0, 0, 0], // Nv 8
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 9
  [4, 3, 2, 0, 0, 0, 0, 0, 0], // Nv 10
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 11
  [4, 3, 3, 0, 0, 0, 0, 0, 0], // Nv 12
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 13
  [4, 3, 3, 1, 0, 0, 0, 0, 0], // Nv 14
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 15
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // Nv 16
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 17
  [4, 3, 3, 3, 1, 0, 0, 0, 0], // Nv 18
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 19
  [4, 3, 3, 3, 2, 0, 0, 0, 0], // Nv 20
];

/** Magia de Pacto (Bruxo 2024): quantidade de espaços e círculo único (recupera em Descanso Curto) */
export const PACT_MAGIC_SLOTS_2024: { slots: number; circle: number }[] = [
  { slots: 1, circle: 1 }, // 1
  { slots: 2, circle: 1 }, // 2
  { slots: 2, circle: 2 }, // 3
  { slots: 2, circle: 2 }, // 4
  { slots: 2, circle: 3 }, // 5
  { slots: 2, circle: 3 }, // 6
  { slots: 2, circle: 4 }, // 7
  { slots: 2, circle: 4 }, // 8
  { slots: 2, circle: 5 }, // 9
  { slots: 2, circle: 5 }, // 10
  { slots: 3, circle: 5 }, // 11
  { slots: 3, circle: 5 }, // 12
  { slots: 3, circle: 5 }, // 13
  { slots: 3, circle: 5 }, // 14
  { slots: 3, circle: 5 }, // 15
  { slots: 3, circle: 5 }, // 16
  { slots: 4, circle: 5 }, // 17
  { slots: 4, circle: 5 }, // 18
  { slots: 4, circle: 5 }, // 19
  { slots: 4, circle: 5 }, // 20
];

export interface SrdQuickSpell {
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  duration: string;
  components: string;
  concentration?: boolean;
  summary: string;
}

/** Magias essenciais do SRD 5.2 para adição rápida em 1 clique */
export const SRD_QUICK_SPELLS: SrdQuickSpell[] = [
  { name: 'Chama Sagrada', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '18 m', duration: 'Instantânea', components: 'V, S', summary: 'Salvaguarda DES ou 1d8 radiante (ignora cobertura).' },
  { name: 'Orientação', level: 0, school: 'Adivinhação', castingTime: '1 Ação', range: 'Toque', duration: 'Conc. 1 min', components: 'V, S', concentration: true, summary: 'Aliado soma 1d4 em teste de perícia escolhida.' },
  { name: 'Raio de Fogo', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: 'Ataque mágico à distância; 1d10 de dano ígneo.' },
  { name: 'Rajada Mística', level: 0, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: 'Feixe mágico (1d10 de energia); novos feixes nos níveis 5, 11 e 17.' },
  { name: 'Armadura Arcana', level: 1, school: 'Abjuração', castingTime: '1 Ação', range: 'Toque', duration: '8 horas', components: 'V, S, M', summary: 'CA base do alvo sem armadura vira 13 + mod. DES.' },
  { name: 'Bênção', level: 1, school: 'Encantamento', castingTime: '1 Ação', range: '9 m', duration: 'Conc. 1 min', components: 'V, S, M', concentration: true, summary: 'Até 3 criaturas somam 1d4 em ataques e salvaguardas.' },
  { name: 'Curar Ferimentos', level: 1, school: 'Abjuração', castingTime: '1 Ação', range: 'Toque', duration: 'Instantânea', components: 'V, S', summary: 'Restaura 2d8 + mod. de conjuração PV ao toque (2024).' },
  { name: 'Destruição Divina', level: 1, school: 'Evocação', castingTime: '1 Ação Bônus', range: 'Pessoal', duration: 'Instantânea', components: 'V', summary: 'Após acertar ataque corpo a corpo: +2d8 radiante (+1d8 vs corruptores/mortos-vivos).' },
  { name: 'Escudo Arcano', level: 1, school: 'Abjuração', castingTime: '1 Reação', range: 'Pessoal', duration: '1 rodada', components: 'V, S', summary: '+5 na CA até seu próximo turno e bloqueia Mísseis Mágicos.' },
  { name: 'Marca do Caçador', level: 1, school: 'Adivinhação', castingTime: '1 Ação Bônus', range: '27 m', duration: 'Conc. 1 h', components: 'V', concentration: true, summary: '+1d6 de energia em seus ataques contra o alvo marcado.' },
  { name: 'Mísseis Mágicos', level: 1, school: 'Evocação', castingTime: '1 Ação', range: '36 m', duration: 'Instantânea', components: 'V, S', summary: '3 dardos que acertam automaticamente (1d4+1 energia cada).' },
  { name: 'Palavra Curativa', level: 1, school: 'Abjuração', castingTime: '1 Ação Bônus', range: '18 m', duration: 'Instantânea', components: 'V', summary: 'Cura 2d4 + mod. de conjuração à distância (2024).' },
  { name: 'Passo Nebuloso', level: 2, school: 'Conjuração', castingTime: '1 Ação Bônus', range: 'Pessoal', duration: 'Instantânea', components: 'V', summary: 'Teletransporta até 9 m para espaço desocupado visível.' },
  { name: 'Bola de Fogo', level: 3, school: 'Evocação', castingTime: '1 Ação', range: '45 m', duration: 'Instantânea', components: 'V, S, M', summary: 'Esfera de 6 m; Salvaguarda DES ou 8d6 ígneo (metade se passar).' },
];

export function findSrdClassByName(name?: string): SrdClassDefinition | undefined {
  if (!name) return undefined;
  const norm = name.trim().toLowerCase();
  return SRD_CLASSES.find((c) => c.name.toLowerCase() === norm || c.id === norm);
}
