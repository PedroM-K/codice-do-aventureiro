import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2, ChevronDown, Search } from 'lucide-react';
import type { CharacterSheet, Currencies, InventoryItem } from '../../types/dnd';
import { calcAttunedCount, calcAutoBaseAC, calcInventoryTotalWeight } from '../../utils/dndRules';
import {
  SRD_ARMORS,
  SRD_WEAPONS,
  WEAPON_MASTERY_SUMMARIES,
} from '../../constants/srd2024Data';
import { BaroqueCorner, RightPageBaroqueFrame } from '../common/GrimoireIcons';
import { FolioBalloon, FolioHeader } from '../common/ManuscriptControls';
import { InkNumberInput } from '../common/InkNumberInput';
import {
  GrimoireColophonControls,
  type GrimoireBookActions,
} from '../common/GrimoireColophonControls';

interface InventoryTabProps {
  sheet: CharacterSheet;
  page?: 'left' | 'right' | 'both';
  bookActions?: GrimoireBookActions;
  onUpdate: (updater: (prev: CharacterSheet) => CharacterSheet) => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  sheet,
  page = 'both',
  bookActions,
  onUpdate,
}) => {
  const [expandedItemIds, setExpandedItemIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyEquipped, setOnlyEquipped] = useState(false);

  const totalWeight = calcInventoryTotalWeight(sheet.inventory);
  const attunedCount = calcAttunedCount(sheet.inventory);

  const handleAddSrdPreset = (key: string) => {
    if (!key) return;
    const [kind, itemName] = key.split('::');
    if (kind === 'wpn') {
      const w = SRD_WEAPONS.find((x) => x.name === itemName);
      if (!w) return;
      const newItem: InventoryItem = {
        id: `item_${Date.now()}`,
        name: w.name,
        quantity: 1,
        equipped: true,
        weight: w.weight,
        category: 'Arma',
        weaponDamage: w.damage,
        weaponMastery: w.mastery,
        description: `${w.damage} · ${w.properties} · Maestria ${w.mastery}: ${WEAPON_MASTERY_SUMMARIES[w.mastery] || ''}`,
      };
      onUpdate((prev) => ({ ...prev, inventory: [newItem, ...prev.inventory] }));
    } else if (kind === 'arm') {
      const a = SRD_ARMORS.find((x) => x.name === itemName);
      if (!a) return;
      const newItem: InventoryItem = {
        id: `item_${Date.now()}`,
        name: a.name,
        quantity: 1,
        equipped: true,
        weight: a.weight,
        category: a.category === 'shield' ? 'Escudo' : 'Armadura',
        armorBaseAc: a.baseAc,
        armorCategory: a.category,
        armorMinStr: a.minStr,
        description:
          a.category === 'shield'
            ? '+2 na Classe de Armadura'
            : `CA ${a.baseAc} (${a.category})${a.minStr ? ` · Req. FOR ${a.minStr}` : ''}`,
      };
      onUpdate((prev) => {
        const nextInv = [newItem, ...prev.inventory];
        if (a.category === 'shield') {
          const formula = prev.acFormula || 'unarmored';
          return {
            ...prev,
            shieldEquipped: true,
            acBase: calcAutoBaseAC(prev.abilities, formula, { shieldEquipped: true }),
            inventory: nextInv,
          };
        }
        return {
          ...prev,
          acFormula: a.category,
          heavyArmorMinStr: a.category === 'heavy' ? a.minStr : undefined,
          acBase: calcAutoBaseAC(prev.abilities, a.category, {
            shieldEquipped: prev.shieldEquipped,
            armorBaseAc: a.baseAc,
          }),
          inventory: nextInv,
        };
      });
    }
  };

  const handleToggleAttuned = (id: string) => {
    onUpdate((prev) => {
      const target = prev.inventory.find((i) => i.id === id);
      if (!target) return prev;
      if (!target.attuned && calcAttunedCount(prev.inventory) >= 3) {
        return prev; // Limite máximo de 3 itens sintonizados (SRD 5.2)
      }
      return {
        ...prev,
        inventory: prev.inventory.map((i) => (i.id === id ? { ...i, attuned: !i.attuned } : i)),
      };
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedItemIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCurrencyChange = (coin: keyof Currencies, val: number) => {
    onUpdate((prev) => ({
      ...prev,
      currencies: {
        ...prev.currencies,
        [coin]: Math.max(0, val),
      },
    }));
  };

  const handleToggleEquipped = (id: string) => {
    onUpdate((prev) => {
      const target = prev.inventory.find((i) => i.id === id);
      const nextInv = prev.inventory.map((item) =>
        item.id === id ? { ...item, equipped: !item.equipped } : item
      );
      if (target?.armorCategory === 'shield') {
        const shieldEquipped = !target.equipped;
        const equippedArmor = nextInv.find(
          (i) => i.equipped && i.armorCategory && i.armorCategory !== 'shield'
        );
        const formula = prev.acFormula || 'custom';
        return {
          ...prev,
          shieldEquipped,
          acBase:
            formula === 'custom'
              ? Math.max(0, prev.acBase + (shieldEquipped ? 2 : -2))
              : calcAutoBaseAC(prev.abilities, formula, {
                  shieldEquipped,
                  armorBaseAc: equippedArmor?.armorBaseAc,
                }),
          inventory: nextInv,
        };
      }
      if (target?.armorCategory) {
        const nextEquip = !target.equipped;
        const formula = nextEquip ? target.armorCategory : 'unarmored';
        return {
          ...prev,
          acFormula: formula,
          heavyArmorMinStr: nextEquip && target.armorCategory === 'heavy' ? target.armorMinStr : undefined,
          acBase: calcAutoBaseAC(prev.abilities, formula, {
            shieldEquipped: prev.shieldEquipped,
            armorBaseAc: nextEquip ? target.armorBaseAc : undefined,
          }),
          inventory: nextInv,
        };
      }
      return { ...prev, inventory: nextInv };
    });
  };

  const handleQuantityChange = (id: string, delta: number) => {
    onUpdate((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      ),
    }));
  };

  const handleAddItem = () => {
    const newItem: InventoryItem = {
      id: `item_${Date.now()}`,
      name: 'Novo Item',
      quantity: 1,
      equipped: false,
      weight: 0,
      description: 'Descrição, propriedades ou peso...',
    };

    onUpdate((prev) => ({
      ...prev,
      inventory: [newItem, ...prev.inventory],
    }));

    setExpandedItemIds((prev) => ({
      ...prev,
      [newItem.id]: true,
    }));
  };

  const handleRemoveItem = (id: string) => {
    onUpdate((prev) => {
      const removed = prev.inventory.find((item) => item.id === id);
      const nextInv = prev.inventory.filter((item) => item.id !== id);
      if (removed?.equipped && removed.armorCategory === 'shield') {
        const remainingShield = nextInv.some((i) => i.equipped && i.armorCategory === 'shield');
        const equippedArmor = nextInv.find(
          (i) => i.equipped && i.armorCategory && i.armorCategory !== 'shield'
        );
        const formula = prev.acFormula || 'custom';
        return {
          ...prev,
          shieldEquipped: remainingShield,
          acBase:
            formula === 'custom'
              ? Math.max(0, prev.acBase - (remainingShield ? 0 : 2))
              : calcAutoBaseAC(prev.abilities, formula, {
                  shieldEquipped: remainingShield,
                  armorBaseAc: equippedArmor?.armorBaseAc,
                }),
          inventory: nextInv,
        };
      }
      if (removed?.equipped && removed.armorCategory) {
        const nextArmor = nextInv.find(
          (i) => i.equipped && i.armorCategory && i.armorCategory !== 'shield'
        );
        const formula =
          nextArmor?.armorCategory && nextArmor.armorCategory !== 'shield'
            ? nextArmor.armorCategory
            : 'unarmored';
        return {
          ...prev,
          acFormula: formula,
          heavyArmorMinStr: formula === 'heavy' ? nextArmor?.armorMinStr : undefined,
          acBase: calcAutoBaseAC(prev.abilities, formula, {
            shieldEquipped: prev.shieldEquipped,
            armorBaseAc: nextArmor?.armorBaseAc,
          }),
          inventory: nextInv,
        };
      }
      return { ...prev, inventory: nextInv };
    });
  };

  const handleUpdateItem = (id: string, updates: Partial<InventoryItem>) => {
    onUpdate((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    }));
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredInventory = sheet.inventory.filter((item) => {
    if (onlyEquipped && !item.equipped) return false;
    if (normalizedQuery) {
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        (item.description || '').toLowerCase().includes(normalizedQuery)
      );
    }
    return true;
  });

  const leftPage = page === 'right' ? null : (
    <div className="relative h-full w-full px-3 sm:px-6 lg:pl-9 lg:pr-8 py-2 sm:py-3 flex flex-col justify-between bg-transparent">
      <BaroqueCorner
        position="bottom-left"
        className="hidden lg:block absolute bottom-1.5 left-5 text-[var(--ink-border)] transition-colors duration-200"
        size={68}
      />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-start space-y-3.5 ink-multiply">
        <FolioHeader title="Moedas" />

        {/* Moedas (PO, PP, PC) em Balão Ornamentado */}
        <FolioBalloon cornerSize={24} insetPx={3} delay={0.04} className="px-4 py-3">
          <div className="space-y-2.5">
            {[
              { key: 'po' as const, label: 'Peças de Ouro (PO)', sub: '', accent: 'text-[#8c5e14]' },
              { key: 'pp' as const, label: 'Peças de Prata (PP)', sub: '10 PP = 1 PO', accent: 'text-[#4a5560]' },
              { key: 'pc' as const, label: 'Peças de Cobre (PC)', sub: '100 PC = 1 PO', accent: 'text-[#7a1818]' },
            ].map(({ key, label, sub, accent }, idx) => (
              <div
                key={key}
                className={`flex items-baseline justify-between ${
                  idx < 2 ? 'border-b border-[var(--ink-border-soft)] pb-2' : 'pb-0.5'
                }`}
              >
                <div>
                  <span className={`font-serif italic font-bold text-base block ${accent}`}>
                    {label}
                  </span>
                  {sub && <span className="font-serif italic text-[11px] text-[#6e5843]">{sub}</span>}
                </div>
                <InkNumberInput
                  allowEmpty
                  min={0}
                  fallbackValue={0}
                  placeholder="—"
                  value={sheet.currencies[key] > 0 ? sheet.currencies[key] : undefined}
                  onCommit={(val) => handleCurrencyChange(key, val ?? 0)}
                  className="w-20 bg-transparent border-b border-[var(--ink-border-soft)] text-right font-ink-num text-2xl font-bold text-[#181009] placeholder:text-[#75624e]/45 focus:outline-none focus:border-[var(--ink-accent)]"
                />
              </div>
            ))}
          </div>
        </FolioBalloon>

        {/* Itens Equipados e Carga Total em Balão Ornamentado */}
        <FolioBalloon cornerSize={24} insetPx={3} delay={0.09} className="flex-1 min-h-0 flex flex-col px-4 py-3">
          <div className="flex-1 min-h-0 flex flex-col space-y-1.5">
            <div className="border-b border-[var(--ink-border-soft)] pb-1 flex items-baseline justify-between gap-2">
              <span className="font-serif italic text-sm font-bold text-[var(--ink-accent)]">
                Equipado ({sheet.inventory.filter((i) => i.equipped).length})
              </span>
              <span
                className={`font-ink-num text-[11px] font-semibold transition-all ${
                  attunedCount >= 3
                    ? 'text-[#7a1818] animate-gold-shimmer px-1.5 rounded-sm bg-[#7a1818]/8'
                    : 'text-[#452466]'
                }`}
                title="Itens Mágicos em Sintonização simultânea (máx. 3 nas regras 2024)"
              >
                Sintonia: {attunedCount}/3
              </span>
              <span
                className={`font-ink-num text-xs ${
                  (sheet.abilities.FOR?.value || 0) > 0 &&
                  totalWeight > (sheet.abilities.FOR?.value || 0) * 7.5
                    ? 'font-bold text-[#8b1414] animate-pulse'
                    : 'text-[#5c462e]'
                }`}
                title={
                  (sheet.abilities.FOR?.value || 0) > 0
                    ? `Capacidade de carga: ${(sheet.abilities.FOR?.value || 0) * 7.5} kg (FOR × 7,5)`
                    : 'Peso somado de todos os itens'
                }
              >
                {totalWeight} kg
              </span>
            </div>
            <div className="flex-1 min-h-0 space-y-1 overflow-y-auto antique-scrollbar pr-1">
              {sheet.inventory.filter((i) => i.equipped).length === 0 ? (
                <p className="font-serif italic text-xs text-[#75624e] py-2">
                  Nenhum item equipado.
                </p>
              ) : (
                sheet.inventory
                  .filter((i) => i.equipped)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-baseline justify-between border-b border-[var(--ink-border-soft)]/50 py-0.5 font-serif text-sm"
                    >
                      <span className="italic font-semibold text-[#181009]">{item.name}</span>
                      <span className="font-ink-num text-xs text-[#214b57]">×{item.quantity}</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </FolioBalloon>

        <GrimoireColophonControls actions={bookActions} className="mt-auto pt-1 pb-0.5 lg:ml-[54px] w-full max-w-[345px]" />
      </div>
    </div>
  );

  const rightPage = page === 'left' ? null : (
    <div className="relative h-full w-full px-2 sm:px-6 lg:pl-7 lg:pr-4 py-2 sm:py-3 flex flex-col">
      <div className="relative flex-1 flex flex-col px-4 sm:px-8 pt-3 pb-5 min-h-0">
        <RightPageBaroqueFrame />

        <div className="relative z-10 mb-2 ink-multiply">
          <FolioHeader title="Inventário" />
        </div>

        <div className="relative z-10 space-y-1.5 border-b border-[#261b12]/50 pb-1.5 mb-2 ink-multiply">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-serif italic text-xs text-[#5c462e]">
              {sheet.inventory.length} {sheet.inventory.length === 1 ? 'item' : 'itens'} · {totalWeight} kg
            </span>
            <select
              aria-label="Adicionar equipamento SRD 2024"
              value=""
              onChange={(e) => handleAddSrdPreset(e.target.value)}
              className="folio-select font-serif italic text-[11px] font-semibold text-[#214b57] max-w-[144px]"
            >
              <option value="">+ Equip. SRD...</option>
              <optgroup label="Armas (com Maestria 2024)">
                {SRD_WEAPONS.map((w) => (
                  <option key={w.name} value={`wpn::${w.name}`}>
                    {w.name} ({w.mastery})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Armaduras & Escudo">
                {SRD_ARMORS.map((a) => (
                  <option key={a.name} value={`arm::${a.name}`}>
                    {a.name} (CA {a.baseAc})
                  </option>
                ))}
              </optgroup>
            </select>
            <button
              type="button"
              onClick={() => setOnlyEquipped((v) => !v)}
              className={`font-serif italic text-[11px] cursor-pointer transition-colors ${
                onlyEquipped ? 'font-bold text-[#214b57] underline' : 'text-[#5c462e] hover:text-[#181009]'
              }`}
            >
              Só Equipados
            </button>
            <button
              type="button"
              onClick={handleAddItem}
              className="flex items-center gap-0.5 font-serif italic text-xs font-bold text-[#181009] hover:text-[#7a1818] active:translate-y-[0.5px] transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo item</span>
            </button>
          </div>

          {sheet.inventory.length > 0 && (
            <div className="flex items-center gap-1.5 border-b border-[#3a2819]/25 pb-0.5">
              <Search className="h-3 w-3 text-[#6e5843] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar item ou propriedade..."
                className="w-full bg-transparent font-serif italic text-xs text-[#181009] placeholder:text-[#75624e]/70 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto antique-scrollbar pr-1 space-y-1.5 min-h-0 ink-multiply">
          {filteredInventory.length === 0 ? (
            <div className="py-10 text-center text-[#6e5843] font-serif italic text-sm">
              {sheet.inventory.length === 0 ? 'Mochila vazia.' : 'Nenhum item encontrado.'}
              {sheet.inventory.length === 0 && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-[#7a1818] underline cursor-pointer"
                  >
                    + Novo item
                  </button>
                </div>
              )}
            </div>
          ) : (
            filteredInventory.map((item) => {
              const isExpanded = !!expandedItemIds[item.id];
              return (
                <div key={item.id} className="border-b border-[#261b12]/45 pb-1">
                  <div
                    onClick={() => toggleExpand(item.id)}
                    className="flex items-center justify-between gap-2 py-1 cursor-pointer hover:bg-[#3a2819]/[0.04]"
                  >
                    <div className="flex items-baseline gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleEquipped(item.id);
                        }}
                        className={`font-serif italic text-[10px] shrink-0 cursor-pointer ${
                          item.equipped
                            ? 'font-bold text-[#214b57] underline'
                            : 'text-[#6e5843] hover:text-[#181009]'
                        }`}
                        title={item.equipped ? 'Equipado (clique para guardar)' : 'Guardado (clique para equipar)'}
                      >
                        {item.equipped ? '[Equipado]' : '[Mochila]'}
                      </button>

                      <input
                        type="text"
                        value={item.name}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleUpdateItem(item.id, { name: e.target.value })}
                        className="flex-1 bg-transparent border-b border-transparent hover:border-[#3a2819]/40 focus:border-[var(--ink-accent)] font-serif font-bold text-sm text-[#181009] focus:outline-none min-w-0"
                      />
                      {item.weaponMastery && (
                        <span
                          className="shrink-0 font-serif italic text-[10px] font-bold text-[#7a1818] border border-[#7a1818]/35 px-1 rounded-xs"
                          title={WEAPON_MASTERY_SUMMARIES[item.weaponMastery] || item.weaponMastery}
                        >
                          {item.weaponMastery}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {item.weight ? (
                        <span className="font-ink-num text-[10.5px] text-[#6e5843]">
                          {Math.round(item.weight * item.quantity * 100) / 100}kg
                        </span>
                      ) : null}
                      <div className="flex items-baseline gap-1 font-serif text-xs">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(item.id, -1)}
                          className="px-1 text-[#5c462e] hover:text-[#7a1818] active:scale-90 transition-transform cursor-pointer"
                        >
                          −
                        </button>
                        <span className="font-ink-num font-bold text-[#181009]">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(item.id, 1)}
                          className="px-1 text-[#5c462e] hover:text-[#214b57] active:scale-90 transition-transform cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="cursor-pointer"
                        aria-label={`Expandir detalhes de ${item.name}`}
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-[#5c462e] transition-transform duration-200 ease-out ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pt-1 pb-2 pl-3 space-y-1.5 border-l border-[#3a2819]/35">
                          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-serif">
                            <label className="flex items-center gap-1 text-[#5c462e] italic">
                              <span>Peso unit. (kg):</span>
                              <InkNumberInput
                                allowDecimal
                                min={0}
                                fallbackValue={0}
                                value={item.weight ?? 0}
                                onCommit={(val) =>
                                  handleUpdateItem(item.id, {
                                    weight: val !== undefined && val >= 0 ? val : 0,
                                  })
                                }
                                aria-label={`Peso unitário de ${item.name} em kg`}
                                className="w-14 bg-transparent border-b border-[#3a2819]/45 text-center font-ink-num font-bold text-[#181009] focus:outline-none focus:border-[var(--ink-accent)]"
                              />
                            </label>

                            <button
                              type="button"
                              disabled={!item.attuned && attunedCount >= 3}
                              onClick={() => handleToggleAttuned(item.id)}
                              className={`italic cursor-pointer ${
                                item.attuned
                                  ? 'font-bold text-[#452466] underline'
                                  : attunedCount >= 3
                                    ? 'text-[#75624e]/50 cursor-not-allowed'
                                    : 'text-[#5c462e] hover:text-[#452466]'
                              }`}
                              title={
                                item.attuned
                                  ? 'Sintonizado (clique para romper vínculo)'
                                  : attunedCount >= 3
                                    ? 'Limite de 3 sintonizações atingido (SRD 5.2)'
                                    : 'Vincular sintonização mágica (máx. 3)'
                              }
                            >
                              {item.attuned ? '✦ Sintonizado' : '+ Sintonizar'}
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={item.description}
                            onChange={(e) => handleUpdateItem(item.id, { description: e.target.value })}
                            className="w-full bg-transparent border-b border-[#3a2819]/40 font-serif text-xs leading-relaxed text-[#181009] focus:outline-none focus:border-[var(--ink-accent)] resize-none"
                            placeholder="Propriedades, dano, notas..."
                          />

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="flex items-center gap-1 font-serif italic text-[11px] text-[#7a1818] hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Riscar Item
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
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
