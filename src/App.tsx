import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type { ActiveTab } from './types/dnd';
import { useGrimoire } from './hooks/useGrimoire';
import { GrimoireFrame } from './components/layout/GrimoireFrame';
import { GrimoireTurnEngine, type TurningState } from './components/layout/GrimoireTurnEngine';
import type { GrimoireBookActions } from './components/common/GrimoireColophonControls';
import { GrimoireNoticeToast } from './components/common/GrimoireNoticeToast';
import { ProfileTab } from './components/tabs/ProfileTab';
import { AttributesAndSkillsTab } from './components/tabs/AttributesAndSkillsTab';
import { SpellsTab } from './components/tabs/SpellsTab';
import { InventoryTab } from './components/tabs/InventoryTab';
import { SheetManagerDrawer } from './components/sheets/SheetManagerDrawer';
import { SkillDiceRollerModal } from './components/dice/SkillDiceRollerModal';
import { QuickBuilderModal } from './components/builder/QuickBuilderModal';
import { PrintableSheet } from './components/print/PrintableSheet';

const TAB_ORDER: ActiveTab[] = ['profile', 'attributes-skills', 'spells', 'inventory'];

export const App: React.FC = () => {
  const {
    isLoaded,
    sheets,
    activeSheetId,
    activeSheet,
    theme,
    activeTab,
    syncStatus,
    isSheetDrawerOpen,
    diceHistory,
    currentRoll,
    isDiceModalOpen,
    notice,
    showNotice,
    dismissNotice,
    setTheme,
    setActiveTab,
    setIsSheetDrawerOpen,
    setIsDiceModalOpen,
    updateActiveSheet,
    createSheet,
    resetActiveSheet,
    switchSheet,
    duplicateSheet,
    deleteSheet,
    exportActiveSheet,
    importSheetFromJson,
    rollSkill,
    rollAbility,
    rollSavingThrow,
    rollInitiative,
    rollGenericDie,
    rerollCurrent,
  } = useGrimoire();

  const [turningState, setTurningState] = useState<TurningState | null>(null);
  const [turnSeq, setTurnSeq] = useState(0);
  const [lastTurnDirection, setLastTurnDirection] = useState(1);
  const [openingKey, setOpeningKey] = useState(0);
  const [coverState, setCoverState] = useState<'closed' | 'opening' | 'open'>('closed');
  const [isQuickBuilderOpen, setIsQuickBuilderOpen] = useState(false);

  const turningStateRef = useRef<TurningState | null>(null);
  const setActiveTabRef = useRef(setActiveTab);

  useEffect(() => {
    turningStateRef.current = turningState;
  }, [turningState]);

  useEffect(() => {
    setActiveTabRef.current = setActiveTab;
  }, [setActiveTab]);

  const handleOpenCover = useCallback(() => {
    setActiveTabRef.current('profile');
    setOpeningKey((k) => k + 1);
    setCoverState('opening');
  }, []);

  const handleCompleteOpening = useCallback(() => {
    setCoverState('open');
  }, []);

  const handleReturnToCover = useCallback(() => {
    turningStateRef.current = null;
    setTurningState(null);
    setCoverState('closed');
  }, []);

  const handleTurnComplete = useCallback(() => {
    const finished = turningStateRef.current;
    turningStateRef.current = null;
    if (finished) {
      setActiveTabRef.current(finished.toTab);
    }
    setTurningState(null);
  }, []);

  const handleTabChange = (newTab: ActiveTab) => {
    if (coverState !== 'open') {
      setCoverState('open');
    }

    const currentOrigin = turningState ? turningState.toTab : activeTab;
    if (newTab === currentOrigin) return;

    const fromIndex = TAB_ORDER.indexOf(currentOrigin);
    const toIndex = TAB_ORDER.indexOf(newTab);
    const direction = toIndex >= fromIndex ? 1 : -1;
    const nextSeq = turnSeq + 1;

    setTurnSeq(nextSeq);
    setLastTurnDirection(direction);

    // No mobile (< 1024px) não há folha dupla 3D: aplica troca imediata mantendo animação suave de fólio
    if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
      turningStateRef.current = null;
      setTurningState(null);
      setActiveTab(newTab);
      return;
    }

    if (turningState) {
      setActiveTab(turningState.toTab);
    }

    const nextTurn: TurningState = {
      fromTab: currentOrigin,
      toTab: newTab,
      direction,
      id: nextSeq,
    };
    turningStateRef.current = nextTurn;
    setTurningState(nextTurn);
  };

  if (!isLoaded || !activeSheet) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0b0806]">
        <div className="text-center space-y-2">
          <p className="font-serif italic text-2xl font-bold tracking-wider text-[#e8ddc9]">
            Abrindo o Grimório...
          </p>
          <span className="font-mono text-xs uppercase tracking-widest text-[#8f7e6a]">
            Carregando pergaminhos locais
          </span>
        </div>
      </div>
    );
  }

  const bookActions: GrimoireBookActions = {
    syncStatus,
    sheetCount: sheets.length,
    onOpenSheetDrawer: () => setIsSheetDrawerOpen(true),
    onExportJson: () => {
      void exportActiveSheet();
    },
    onImportJson: async (json) => {
      await importSheetFromJson(json);
    },
  };

  const renderPage = (tab: ActiveTab, page: 'left' | 'right' | 'both') => {
    switch (tab) {
      case 'profile':
        return (
          <ProfileTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onNotify={showNotice}
            onOpenBuilder={() => setIsQuickBuilderOpen(true)}
          />
        );
      case 'attributes-skills':
        return (
          <AttributesAndSkillsTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onRollSkill={rollSkill}
            onRollAbility={rollAbility}
            onRollSavingThrow={rollSavingThrow}
            onRollInitiative={rollInitiative}
          />
        );
      case 'spells':
        return (
          <SpellsTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
            onNotify={showNotice}
          />
        );
      case 'inventory':
        return (
          <InventoryTab
            sheet={activeSheet}
            page={page}
            bookActions={bookActions}
            onUpdate={updateActiveSheet}
          />
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0b0806] text-[#1e160f] relative selection:bg-[#7a1818]/20">
      <div className="no-print">
        <GrimoireFrame
          activeTab={turningState ? turningState.toTab : activeTab}
          theme={theme}
          turnSeq={turnSeq}
          turnDirection={lastTurnDirection}
          openingKey={openingKey}
          coverState={coverState}
          characterName={activeSheet.profile.name}
          onOpenCover={handleOpenCover}
          onCompleteOpening={handleCompleteOpening}
          onTabChange={handleTabChange}
        >
          <GrimoireTurnEngine
            activeTab={activeTab}
            sheet={activeSheet}
            turningState={turningState}
            lastDirection={lastTurnDirection}
            onTurnComplete={handleTurnComplete}
            renderPage={renderPage}
          />
        </GrimoireFrame>
      </div>

      {/* Gaveta do Gerenciador de Múltiplas Fichas & Ações do Tomo */}
      <SheetManagerDrawer
        isOpen={isSheetDrawerOpen}
        sheets={sheets}
        activeSheetId={activeSheetId}
        theme={theme}
        syncStatus={syncStatus}
        onClose={() => setIsSheetDrawerOpen(false)}
        onSwitchSheet={switchSheet}
        onCreateSheet={createSheet}
        onDuplicateSheet={duplicateSheet}
        onDeleteSheet={deleteSheet}
        onResetActiveSheet={resetActiveSheet}
        onExportJson={() => {
          void exportActiveSheet();
        }}
        onImportJson={async (json) => {
          await importSheetFromJson(json);
        }}
        onPrint={() => window.print()}
        onToggleTheme={setTheme}
        onReplayOpening={handleReturnToCover}
      />

      {/* Modal de Rolagem de Perícias, Atributos, Salvaguardas e Dados */}
      <SkillDiceRollerModal
        isOpen={isDiceModalOpen}
        roll={currentRoll}
        history={diceHistory}
        heroicInspiration={activeSheet.heroicInspiration}
        exhaustionLevel={activeSheet.exhaustionLevel}
        onUseHeroicInspiration={() => {
          updateActiveSheet((prev) => ({ ...prev, heroicInspiration: false }));
          rerollCurrent();
          showNotice('Inspiração Heroica gasta para rolar novamente!');
        }}
        onClose={() => setIsDiceModalOpen(false)}
        onReroll={rerollCurrent}
        onRollDie={rollGenericDie}
      />

      {/* Modal de Assistente de Criação e Evolução D&D 5.5e */}
      {isQuickBuilderOpen && (
        <QuickBuilderModal
          key={`${activeSheet.id}-builder`}
          isOpen={isQuickBuilderOpen}
          sheet={activeSheet}
          onClose={() => setIsQuickBuilderOpen(false)}
          onApply={(updater, msg) => {
            updateActiveSheet(updater);
            showNotice(msg);
          }}
        />
      )}

      {/* Aviso discreto em estilo pergaminho */}
      <GrimoireNoticeToast notice={notice} onDismiss={dismissNotice} />

      {/* Visão de Impressão A4 (@media print) */}
      <PrintableSheet sheet={activeSheet} />
      </div>
    </MotionConfig>
  );
};

export default App;
