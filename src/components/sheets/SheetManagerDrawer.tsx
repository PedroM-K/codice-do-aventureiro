import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  Copy,
  Trash2,
  Check,
  AlertTriangle,
  RotateCcw,
  Download,
  Upload,
  Printer,
  Sun,
  Moon,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import type { CharacterSheet, ThemeMode } from '../../types/dnd';
import { CC_BY_40_URL, SRD_52_SOURCE_URL } from '../../constants/srd2024Data';

interface SheetManagerDrawerProps {
  isOpen: boolean;
  sheets: CharacterSheet[];
  activeSheetId: string;
  theme: ThemeMode;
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
  onReplayOpening?: () => void;
}

export const SheetManagerDrawer: React.FC<SheetManagerDrawerProps> = ({
  isOpen,
  sheets,
  activeSheetId,
  theme,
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
  onReplayOpening,
}) => {
  const [sheetToDelete, setSheetToDelete] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sheetToDelete) setSheetToDelete(null);
        else if (showResetConfirm) setShowResetConfirm(false);
        else onClose();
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
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="sheet-drawer-root"
          role="dialog"
          aria-modal="true"
          aria-label="Grimório de Múltiplas Fichas"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeOut' } }}
          className={`fixed inset-0 z-50 flex justify-end no-print ${
            isOpen ? '' : 'pointer-events-none'
          }`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18, ease: 'easeOut' } }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70"
          />

          {/* Gaveta de Encadernação e Utilitários */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%', transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } }}
            transition={{ type: 'spring', damping: 32, stiffness: 340, mass: 0.85 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l-2 border-[#4a3520] bg-[#16100a] p-5 shadow-2xl overflow-y-auto text-[#eadecb]"
          >
            {/* Cabeçalho + Status IndexedDB */}
            <div className="flex items-start justify-between border-b border-[#4a3520]/60 pb-3">
              <div>
                <h2 className="font-serif italic text-xl font-bold tracking-wide text-[#eadbc0]">
                  Grimório de Múltiplas Fichas
                </h2>
                <div className="mt-1 flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[#9d8b75]">
                  <span>
                    {sheets.length} {sheets.length === 1 ? 'ficha salva' : 'fichas salvas'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-[#6fa388]">
                    <CheckCircle2 className="h-3 w-3" /> SINCRONIZADO
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded p-1.5 text-[#a89885] hover:bg-[#2a1d11] hover:text-[#eadbc0] cursor-pointer"
                title="Fechar gaveta"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ferramentas do Tomo (Backup JSON, Impressão PDF, Iluminação) */}
            <div className="py-3 border-b border-[#4a3520]/45 space-y-2">
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#8c7a65]">
                Arquivos & Pergaminho
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="flex items-center justify-center gap-1.5 rounded-sm border border-[#4a3520] bg-[#21170e] py-1.5 font-serif text-xs font-semibold text-[#e6d7bd] hover:border-[#b68d4c] cursor-pointer transition"
                >
                  <Download className="h-3.5 w-3.5 text-[#c29b59]" />
                  <span>Exportar .JSON</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-1.5 rounded-sm border border-[#4a3520] bg-[#21170e] py-1.5 font-serif text-xs font-semibold text-[#e6d7bd] hover:border-[#b68d4c] cursor-pointer transition"
                >
                  <Upload className="h-3.5 w-3.5 text-[#c29b59]" />
                  <span>Importar .JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setTimeout(onPrint, 120);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-sm border border-[#4a3520] bg-[#21170e] py-1.5 font-serif text-xs font-semibold text-[#e6d7bd] hover:border-[#b68d4c] cursor-pointer transition"
                >
                  <Printer className="h-3.5 w-3.5 text-[#c29b59]" />
                  <span>Imprimir / PDF A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTheme(theme === 'editorial-light' ? 'gothic-dark' : 'editorial-light')}
                  className="flex items-center justify-center gap-1.5 rounded-sm border border-[#4a3520] bg-[#21170e] py-1.5 font-serif text-xs font-semibold text-[#e6d7bd] hover:border-[#b68d4c] cursor-pointer transition"
                >
                  {theme === 'editorial-light' ? (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[#b68d4c]" />
                      <span>Luz Noturna</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[#c29b59]" />
                      <span>Luz Clássica</span>
                    </>
                  )}
                </button>
              </div>

              {onReplayOpening && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(onReplayOpening, 140);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-[#4a3520]/85 bg-[#1b120b] py-1.5 font-serif italic text-xs font-semibold text-[#d6c2a0] hover:border-[#b68d4c] hover:text-[#f0dfc2] cursor-pointer transition"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#c29b59]" />
                  <span>Fechar Tomo (Ver Capa)</span>
                </button>
              )}
            </div>

            {/* Ações de Criação e Reset */}
            <div className="py-3 space-y-2">
              <button
                type="button"
                onClick={onCreateSheet}
                className="flex w-full items-center justify-center gap-2 rounded-sm border border-dashed border-[#6b4f30] bg-[#241910] py-2 font-serif italic text-sm font-bold text-[#eadbc0] hover:border-[#8B1E1E] hover:bg-[#8B1E1E]/20 cursor-pointer transition"
              >
                <Plus className="h-4 w-4 text-[#b84444]" />
                <span>Criar Nova Ficha em Branco</span>
              </button>

              {onResetActiveSheet && (
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-sm border border-[#4a3520]/60 bg-[#1c130b] py-1.5 font-serif italic text-xs font-semibold text-[#9e8d79] hover:text-[#d97c7c] hover:border-[#8B1E1E]/50 cursor-pointer transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Zerar Campos da Ficha Atual</span>
                </button>
              )}
            </div>

            {/* Lista de Fichas */}
            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1 antique-scrollbar">
              {sheets.map((sheet) => {
                const isActive = sheet.id === activeSheetId;
                const formattedDate = new Date(sheet.updatedAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={sheet.id}
                    className={`relative flex flex-col gap-1.5 rounded-sm border p-3 transition-all ${
                      isActive
                        ? 'border-[#962929] bg-[#281910] shadow-md'
                        : 'border-[#4a3520]/50 bg-[#1d140c] hover:border-[#705334]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        onClick={() => onSwitchSheet(sheet.id)}
                        className="flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <h3 className="font-serif italic text-base font-bold text-[#eadbc0] hover:text-[#d97c7c] transition">
                            {sheet.profile.name || 'Personagem Sem Nome'}
                          </h3>
                          {isActive && (
                            <span className="flex items-center gap-0.5 rounded-sm bg-[#8B1E1E]/35 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#e59898]">
                              <Check className="h-2.5 w-2.5" /> ATIVA
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-serif text-[#a89885]">
                          Nível {sheet.profile.level} • {sheet.profile.characterClass || 'Classe indefinida'} ({sheet.profile.race || 'Raça indefinida'})
                        </p>
                        <p className="font-mono text-[10px] text-[#75624d]">
                          Atualizado: {formattedDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDuplicateSheet(sheet.id)}
                          className="rounded p-1.5 text-[#9e8d79] hover:bg-[#2e2014] hover:text-[#d7b679] cursor-pointer transition"
                          title="Duplicar esta ficha"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSheetToDelete(sheet.id)}
                          disabled={sheets.length <= 1}
                          className={`rounded p-1.5 transition ${
                            sheets.length <= 1
                              ? 'text-[#3c2d1e] cursor-not-allowed'
                              : 'text-[#9e8d79] hover:bg-[#8B1E1E]/25 hover:text-[#d97c7c] cursor-pointer'
                          }`}
                          title={sheets.length <= 1 ? 'Não é possível excluir a única ficha restante' : 'Excluir esta ficha'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 border-t border-[#4a3520]/45 pt-2.5 text-[10px] leading-snug font-serif italic text-[#8c7a65]">
              Este trabalho inclui material adaptado do{' '}
              <a
                href={SRD_52_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#eadbc0]"
              >
                System Reference Document 5.2 (“SRD 5.2”)
              </a>{' '}
              by Wizards of the Coast LLC, licenciado sob a{' '}
              <a
                href={CC_BY_40_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#eadbc0]"
              >
                Creative Commons Attribution 4.0 International (CC-BY-4.0)
              </a>
              . Projeto independente, sem afiliação ou endosso da Wizards of the Coast.
            </div>

            {/* Modais de Confirmação com transição suave */}
            <AnimatePresence>
              {sheetToDelete && (
                <motion.div
                  key="confirm-delete"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4"
                >
                  <motion.div
                    initial={{ scale: 0.94, y: 8, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.95, y: 6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="w-full max-w-xs rounded-sm border-2 border-[#8B1E1E] bg-[#20150d] p-4 shadow-xl text-[#eadbc0]"
                  >
                    <div className="flex items-center gap-2 text-[#e07b7b]">
                      <AlertTriangle className="h-5 w-5" />
                      <h4 className="font-serif font-bold">Confirmar Exclusão</h4>
                    </div>
                    <p className="mt-2 text-xs font-serif text-[#b5a48f] leading-relaxed">
                      Esta ação apagará permanentemente a ficha do armazenamento local (IndexedDB). Deseja prosseguir?
                    </p>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSheetToDelete(null)}
                        className="rounded-sm border border-[#5a4328] px-3 py-1 font-mono text-xs text-[#b5a48f] hover:bg-[#2e2014] cursor-pointer transition-colors"
                      >
                        CANCELAR
                      </button>
                      <button
                        type="button"
                        onClick={confirmDelete}
                        className="rounded-sm bg-[#8B1E1E] px-3 py-1 font-mono text-xs font-bold text-white hover:opacity-90 cursor-pointer transition-opacity"
                      >
                        EXCLUIR
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {showResetConfirm && (
                <motion.div
                  key="confirm-reset"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4"
                >
                  <motion.div
                    initial={{ scale: 0.94, y: 8, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.95, y: 6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="w-full max-w-xs rounded-sm border-2 border-[#8B1E1E] bg-[#20150d] p-4 shadow-xl text-[#eadbc0]"
                  >
                    <div className="flex items-center gap-2 text-[#e07b7b]">
                      <RotateCcw className="h-5 w-5" />
                      <h4 className="font-serif font-bold">Zerar Ficha Atual?</h4>
                    </div>
                    <p className="mt-2 text-xs font-serif text-[#b5a48f] leading-relaxed">
                      Todos os campos, atributos, magias e inventário desta ficha serão restaurados para zero.
                    </p>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowResetConfirm(false)}
                        className="rounded-sm border border-[#5a4328] px-3 py-1 font-mono text-xs text-[#b5a48f] hover:bg-[#2e2014] cursor-pointer transition-colors"
                      >
                        CANCELAR
                      </button>
                      <button
                        type="button"
                        onClick={confirmReset}
                        className="rounded-sm bg-[#8B1E1E] px-3 py-1 font-mono text-xs font-bold text-white hover:opacity-90 cursor-pointer transition-opacity"
                      >
                        ZERAR TUDO
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
