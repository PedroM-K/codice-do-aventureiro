import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { BookThemeConfig, CharacterSheet, ThemeMode } from '../../types/dnd';
import type { LegalTabId } from '../legal/LegalInfoModal';
import { DEFAULT_BOOK_THEME } from '../../constants/defaultSheet';
import { BaroqueCorner } from '../common/GrimoireIcons';
import { BookColorCustomizer } from '../theme/BookColorCustomizer';

export type DrawerTabId = 'sheets' | 'appearance';

interface SheetManagerDrawerProps {
  isOpen: boolean;
  initialTab?: DrawerTabId;
  sheets: CharacterSheet[];
  activeSheetId: string;
  theme: ThemeMode;
  bookTheme?: BookThemeConfig;
  syncStatus: 'synced' | 'saving';
  onClose: () => void;
  onSwitchSheet: (id: string) => void;
  onCreateSheet: () => void;
  onDuplicateSheet: (id: string) => void;
  onDeleteSheet: (id: string) => void;
  onResetActiveSheet?: () => void;
  onExportJson: () => void;
  onImportJson: (json: string) => void;
  onPrint: () => void;
  onToggleTheme: (theme: ThemeMode) => void;
  onUpdateBookTheme?: (bookTheme: BookThemeConfig) => void;
  onReplayOpening?: () => void;
  onOpenLegal?: (tab?: LegalTabId) => void;
}

export const SheetManagerDrawer: React.FC<SheetManagerDrawerProps> = ({
  isOpen,
  initialTab = 'sheets',
  sheets,
  activeSheetId,
  theme,
  bookTheme = DEFAULT_BOOK_THEME,
  syncStatus: _syncStatus,
  onClose,
  onSwitchSheet,
  onCreateSheet,
  onDuplicateSheet,
  onDeleteSheet,
  onResetActiveSheet,
  onExportJson,
  onImportJson,
  onPrint,
  onToggleTheme,
  onUpdateBookTheme,
  onReplayOpening,
  onOpenLegal,
}) => {
  const [selectedTab, setSelectedTab] = useState<DrawerTabId | null>(null);
  const [sheetToDelete, setSheetToDelete] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTab: DrawerTabId = selectedTab ?? initialTab;

  const handleClose = () => {
    setSelectedTab(null);
    setSheetToDelete(null);
    setShowResetConfirm(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sheetToDelete) setSheetToDelete(null);
        else if (showResetConfirm) setShowResetConfirm(false);
        else {
          setSelectedTab(null);
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, sheetToDelete, showResetConfirm, onClose]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportJson(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmDelete = () => {
    if (sheetToDelete) {
      onDeleteSheet(sheetToDelete);
      setSheetToDelete(null);
    }
  };

  const confirmReset = () => {
    if (onResetActiveSheet) {
      onResetActiveSheet();
      setShowResetConfirm(false);
      handleClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="sheet-drawer-root"
          role="dialog"
          aria-modal="true"
          aria-label="Índice do Tomo"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-end justify-center sm:justify-start p-0 sm:p-4 sm:pl-7 sm:pb-7 bg-black/45 no-print"
        >
          {/* Bilhete compacto em pergaminho (bottom-sheet no mobile) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', damping: 28, stiffness: 360, mass: 0.78 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundImage: 'url(./textures/tab-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative w-full sm:max-w-[336px] max-h-[82vh] sm:max-h-[78vh] flex flex-col rounded-t-md sm:rounded-xs border-t-2 border-x-2 sm:border-2 border-[var(--ink-border)] bg-[#e6d5b2] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 shadow-[0_22px_60px_rgba(0,0,0,0.88)] text-[#1c1209]"
          >
            <div className="pointer-events-none absolute inset-[4px] border border-[var(--ink-border-soft)]" />
            <BaroqueCorner position="top-left" size={22} className="absolute top-0.5 left-0.5 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="top-right" size={22} className="absolute top-0.5 right-0.5 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="bottom-left" size={22} className="absolute bottom-0.5 left-0.5 opacity-75 text-[var(--ink-border)]" />
            <BaroqueCorner position="bottom-right" size={22} className="absolute bottom-0.5 right-0.5 opacity-75 text-[var(--ink-border)]" />

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Cabeçalho Enxuto com 2 Abas em Tinta */}
            <div className="relative z-10 flex items-center justify-between border-b border-[#3a2819]/35 pb-2 ink-multiply">
              <div className="flex items-center gap-4 font-serif text-sm">
                <button
                  type="button"
                  onClick={() => setSelectedTab('sheets')}
                  className={`pb-0.5 transition-colors cursor-pointer ${
                    activeTab === 'sheets'
                      ? 'font-bold text-[var(--ink-accent)] border-b-2 border-[var(--ink-accent)]'
                      : 'italic text-[#5c462e] hover:text-[#181009]'
                  }`}
                >
                  Fichas ({sheets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTab('appearance')}
                  className={`pb-0.5 transition-colors cursor-pointer ${
                    activeTab === 'appearance'
                      ? 'font-bold text-[var(--ink-accent)] border-b-2 border-[var(--ink-accent)]'
                      : 'italic text-[#5c462e] hover:text-[#181009]'
                  }`}
                >
                  Aparência
                </button>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="p-0.5 text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
                title="Fechar"
                aria-label="Fechar índice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Corpo da Aba Selecionada */}
            <div className="relative z-10 pt-2.5 overflow-y-auto antique-scrollbar ink-multiply">
              {activeTab === 'appearance' && onUpdateBookTheme ? (
                <BookColorCustomizer
                  bookTheme={bookTheme}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                  onChange={onUpdateBookTheme}
                />
              ) : (
                <div className="space-y-2.5">
                  {/* Lista em linhas de tinta */}
                  <div className="max-h-[205px] overflow-y-auto antique-scrollbar divide-y divide-[#3a2819]/20 pr-0.5">
                    {sheets.map((sheet) => {
                      const isActive = sheet.id === activeSheetId;
                      return (
                        <div
                          key={sheet.id}
                          className="group flex items-center justify-between gap-2 py-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSwitchSheet(sheet.id);
                              handleClose();
                            }}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  isActive ? 'bg-[var(--ink-accent)]' : 'bg-[#3a2819]/25'
                                }`}
                              />
                              <span
                                className={`truncate font-serif text-[13.5px] ${
                                  isActive
                                    ? 'font-bold italic text-[#181009]'
                                    : 'text-[#3b2816] group-hover:text-[#181009]'
                                }`}
                              >
                                {sheet.profile.name || 'Personagem Sem Nome'}
                              </span>
                            </div>
                            <div className="pl-3 font-serif italic text-[10.5px] text-[#6e5843] truncate">
                              {sheet.profile.level > 0 ? `Nv ${sheet.profile.level} · ` : ''}
                              {sheet.profile.characterClass || 'Em branco'}
                              {sheet.profile.race ? ` (${sheet.profile.race})` : ''}
                            </div>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0 opacity-75 sm:opacity-45 sm:group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => onDuplicateSheet(sheet.id)}
                              className="p-1 text-[#5c462e] hover:text-[#181009] cursor-pointer"
                              title="Duplicar ficha"
                              aria-label="Duplicar ficha"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetToDelete(sheet.id)}
                              disabled={sheets.length <= 1}
                              className={`p-1 ${
                                sheets.length <= 1
                                  ? 'text-[#3a2819]/25 cursor-not-allowed'
                                  : 'text-[#5c462e] hover:text-[#7a1818] cursor-pointer'
                              }`}
                              title={
                                sheets.length <= 1
                                  ? 'Não é possível excluir a única ficha'
                                  : 'Excluir ficha'
                              }
                              aria-label="Excluir ficha"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Ações manuscritas compactas */}
                  <div className="border-t border-[#3a2819]/30 pt-2 space-y-1 font-serif italic text-[11.5px]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#181009]">
                      <button
                        type="button"
                        onClick={onCreateSheet}
                        className="inline-flex items-center gap-0.5 font-bold text-[var(--ink-accent)] hover:underline cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Nova ficha</span>
                      </button>

                      {onResetActiveSheet && (
                        <>
                          <span className="text-[#75624e]/60" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setShowResetConfirm(true)}
                            className="text-[#5c462e] hover:text-[#7a1818] cursor-pointer"
                          >
                            Zerar atual
                          </button>
                        </>
                      )}

                      {onReplayOpening && (
                        <>
                          <span className="text-[#75624e]/60" aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              handleClose();
                              window.setTimeout(onReplayOpening, 120);
                            }}
                            className="inline-flex items-center gap-1 text-[#5c462e] hover:text-[#181009] cursor-pointer"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>Ver capa</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#5c462e]">
                      <button
                        type="button"
                        onClick={onExportJson}
                        className="hover:text-[#181009] hover:underline cursor-pointer"
                      >
                        Salvar .JSON
                      </button>
                      <span className="text-[#75624e]/60" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="hover:text-[#181009] hover:underline cursor-pointer"
                      >
                        Importar .JSON
                      </button>
                      <span className="text-[#75624e]/60" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          setTimeout(onPrint, 120);
                        }}
                        className="hover:text-[#181009] hover:underline cursor-pointer"
                      >
                        Imprimir A4
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Rodapé legal de uma linha */}
            {onOpenLegal && (
              <div className="relative z-10 mt-2.5 border-t border-[#3a2819]/25 pt-1.5 flex items-center justify-center gap-2 font-serif italic text-[10px] text-[#6e5843] ink-multiply">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenLegal('license');
                  }}
                  className="hover:text-[#181009] underline cursor-pointer"
                >
                  Licença SRD 5.2
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenLegal('privacy');
                  }}
                  className="hover:text-[#181009] underline cursor-pointer"
                >
                  Privacidade (LGPD)
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenLegal('terms');
                  }}
                  className="hover:text-[#181009] underline cursor-pointer"
                >
                  Termos
                </button>
              </div>
            )}

            {/* Confirmação em pergaminho para Excluir / Zerar */}
            <AnimatePresence>
              {sheetToDelete && (
                <motion.div
                  key="confirm-delete"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-[#f3e6cb]/95 p-4"
                >
                  <div className="w-full space-y-2.5 text-center font-serif">
                    <div className="inline-flex items-center gap-1.5 font-bold text-sm text-[#7a1818]">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Excluir esta ficha?</span>
                    </div>
                    <p className="text-xs italic text-[#5c462e]">
                      A ficha será removida do armazenamento local deste navegador.
                    </p>
                    <div className="flex justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSheetToDelete(null)}
                        className="border border-[#3a2819]/45 px-3 py-1 text-xs text-[#3b2816] hover:bg-[#3a2819]/10 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={confirmDelete}
                        className="border border-[#7a1818] bg-[#7a1818] px-3 py-1 text-xs font-bold text-[#f4ead2] hover:opacity-90 cursor-pointer"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {showResetConfirm && (
                <motion.div
                  key="confirm-reset"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-[#f3e6cb]/95 p-4"
                >
                  <div className="w-full space-y-2.5 text-center font-serif">
                    <div className="inline-flex items-center gap-1.5 font-bold text-sm text-[#7a1818]">
                      <RotateCcw className="h-4 w-4" />
                      <span>Zerar ficha atual?</span>
                    </div>
                    <p className="text-xs italic text-[#5c462e]">
                      Atributos, PV, magias e inventário desta ficha voltarão para zero.
                    </p>
                    <div className="flex justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        className="border border-[#3a2819]/45 px-3 py-1 text-xs text-[#3b2816] hover:bg-[#3a2819]/10 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={confirmReset}
                        className="border border-[#7a1818] bg-[#7a1818] px-3 py-1 text-xs font-bold text-[#f4ead2] hover:opacity-90 cursor-pointer"
                      >
                        Zerar Tudo
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
