import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FileText,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  CC_BY_40_URL,
  SRD_52_ATTRIBUTION_VERBATIM,
  SRD_52_SOURCE_URL,
} from '../../constants/srd2024Data';
import { BaroqueCorner } from '../common/GrimoireIcons';
import { FolioHeader } from '../common/ManuscriptControls';

export type LegalTabId = 'license' | 'privacy' | 'terms';

interface LegalInfoModalProps {
  isOpen: boolean;
  initialTab?: LegalTabId;
  onClose: () => void;
  onExportJson?: () => void;
  onEraseAllLocalData?: () => Promise<void>;
}

const LEGAL_TABS: Array<{ id: LegalTabId; label: string; icon: React.ReactNode }> = [
  { id: 'license', label: 'Licença & SRD 5.2', icon: <Scale className="h-3.5 w-3.5" /> },
  { id: 'privacy', label: 'Privacidade (LGPD)', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  { id: 'terms', label: 'Termos de Uso', icon: <FileText className="h-3.5 w-3.5" /> },
];

export const LegalInfoModal: React.FC<LegalInfoModalProps> = ({
  isOpen,
  initialTab = 'license',
  onClose,
  onExportJson,
  onEraseAllLocalData,
}) => {
  const [selectedTab, setSelectedTab] = useState<LegalTabId | null>(null);
  const [confirmEraseStep, setConfirmEraseStep] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const activeLegalTab = selectedTab ?? initialTab;

  const handleClose = () => {
    setSelectedTab(null);
    setConfirmEraseStep(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTab(null);
        setConfirmEraseStep(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleConfirmErase = async () => {
    if (!onEraseAllLocalData || isErasing) return;
    setIsErasing(true);
    try {
      await onEraseAllLocalData();
      handleClose();
    } finally {
      setIsErasing(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0d0804]/82 p-3 sm:p-5 no-print"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundImage: 'url(./textures/page-right-vellum.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto antique-scrollbar rounded-sm border-[3px] border-[#3a2819]/85 bg-[#e6d5b2] text-[#1c1209] shadow-[0_28px_80px_rgba(0,0,0,0.9)] p-5 sm:p-7"
          >
            <BaroqueCorner position="top-left" size={36} className="absolute top-1 left-1 opacity-65 text-[#3a2819]" />
            <BaroqueCorner position="top-right" size={36} className="absolute top-1 right-1 opacity-65 text-[#3a2819]" />
            <BaroqueCorner position="bottom-left" size={36} className="absolute bottom-1 left-1 opacity-65 text-[#3a2819]" />
            <BaroqueCorner position="bottom-right" size={36} className="absolute bottom-1 right-1 opacity-65 text-[#3a2819]" />

            <div className="relative z-10 flex items-start justify-between gap-3 border-b border-[#3a2819]/35 pb-3 mb-4 ink-multiply">
              <div className="flex-1">
                <FolioHeader title="Avisos Legais" />
                <h2 id="legal-modal-title" className="sr-only">
                  Licença, Privacidade e Termos de Uso
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Fechar aviso legal"
                className="p-1.5 text-[#5c462e] hover:text-[#181009] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Navegação interna */}
            <div className="relative z-10 flex flex-wrap gap-1.5 border-b border-[#3a2819]/30 pb-3 mb-4 ink-multiply">
              {LEGAL_TABS.map((tab) => {
                const active = activeLegalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSelectedTab(tab.id);
                      setConfirmEraseStep(false);
                    }}
                    className={`inline-flex items-center gap-1.5 border px-3 py-1 font-serif text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--ink-accent)] bg-[var(--ink-accent)] text-[#f4ead2]'
                        : 'border-[#3a2819]/40 bg-[#f6ecd4]/75 text-[#3b2816] hover:bg-[#3a2819]/10'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Conteúdo da Aba Selecionada */}
            <div className="relative z-10 space-y-3.5 font-serif text-[13px] leading-relaxed text-[#1c1209] ink-multiply">
              {activeLegalTab === 'license' && (
                <>
                  <section className="border border-[#3a2819]/30 bg-[#3a2819]/[0.04] p-3 space-y-1.5">
                    <h3 className="font-bold text-sm text-[#181009]">
                      1. Conteúdo Aberto — SRD 5.2 (CC-BY-4.0)
                    </h3>
                    <p className="italic text-xs bg-[#f6ecd4]/70 border border-[#3a2819]/25 p-2 select-all">
                      {SRD_52_ATTRIBUTION_VERBATIM}
                    </p>
                    <p className="text-xs text-[#3b2816]">
                      Este projeto usa apenas mecânicas abertas do{' '}
                      <a
                        href={SRD_52_SOURCE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-semibold inline-flex items-center gap-0.5 text-[var(--ink-accent)]"
                      >
                        SRD 5.2
                        <ExternalLink className="h-3 w-3" />
                      </a>{' '}
                      (Wizards of the Coast LLC), sob a licença{' '}
                      <a
                        href={CC_BY_40_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-semibold inline-flex items-center gap-0.5 text-[var(--ink-accent)]"
                      >
                        CC-BY-4.0
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      .
                    </p>
                  </section>

                  <section className="space-y-1">
                    <h3 className="font-bold text-sm text-[#181009]">
                      2. Código-Fonte (MIT)
                    </h3>
                    <p>
                      O código-fonte e as ilustrações próprias são distribuídos gratuitamente, sem
                      fins lucrativos, sob a <strong>Licença MIT</strong> (arquivo{' '}
                      <code>LICENSE</code>).
                    </p>
                  </section>

                  <section className="space-y-1">
                    <h3 className="font-bold text-sm text-[#181009]">
                      3. Independência e Marcas
                    </h3>
                    <p>
                      Projeto independente, sem afiliação, patrocínio ou endosso da Wizards of the
                      Coast LLC. Nenhuma marca registrada ou conteúdo proprietário fora do SRD 5.2 é
                      redistribuído (Lei nº 9.279/1996 e Lei nº 9.610/1998).
                    </p>
                  </section>
                </>
              )}

              {activeLegalTab === 'privacy' && (
                <>
                  <section className="border border-[#3a2819]/30 bg-[#3a2819]/[0.04] p-3 space-y-1.5">
                    <h3 className="font-bold text-sm text-[#181009]">
                      Privacidade — LGPD (Lei nº 13.709/2018)
                    </h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-[#2b1d11]">
                      <li>
                        <strong>Sem servidor:</strong> não há banco de dados remoto, conta, cookies de
                        rastreamento, analytics ou anúncios.
                      </li>
                      <li>
                        <strong>Armazenamento local (IndexedDB):</strong> fichas, notas, tema e
                        retratos ficam salvos apenas no navegador do seu dispositivo.
                      </li>
                      <li>
                        <strong>Fontes locais:</strong> as fontes tipográficas são carregadas junto ao
                        site, sem requisições a servidores externos como Google Fonts.
                      </li>
                      <li>
                        <strong>Hospedagem:</strong> provedores de hospedagem estática (como GitHub
                        Pages) podem registrar logs básicos de acesso (IP e horário) conforme a política
                        do próprio provedor.
                      </li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="font-bold text-sm text-[#181009]">
                      Seus Dados (Art. 18 da LGPD)
                    </h3>
                    <p className="text-xs text-[#3b2816]">
                      Você pode exportar suas fichas em JSON (portabilidade) ou apagar tudo deste
                      navegador:
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {onExportJson && (
                        <button
                          type="button"
                          onClick={onExportJson}
                          className="inline-flex items-center gap-1.5 border border-[#3a2819]/60 bg-[#f6ecd4] px-3 py-1.5 text-xs font-bold text-[#181009] hover:border-[var(--ink-accent)] hover:text-[var(--ink-accent)] cursor-pointer transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Exportar .JSON</span>
                        </button>
                      )}

                      {onEraseAllLocalData && !confirmEraseStep && (
                        <button
                          type="button"
                          onClick={() => setConfirmEraseStep(true)}
                          className="inline-flex items-center gap-1.5 border border-[#7a1818] bg-[#7a1818]/10 px-3 py-1.5 text-xs font-bold text-[#7a1818] hover:bg-[#7a1818] hover:text-[#f4ead2] cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Apagar Dados Locais</span>
                        </button>
                      )}
                    </div>

                    {confirmEraseStep && (
                      <div className="border border-[#7a1818] bg-[#7a1818]/10 p-3 space-y-2">
                        <div className="flex items-start gap-2 text-xs font-bold text-[#7a1818]">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>
                            Apagar permanentemente todas as fichas e personalizações salvas neste
                            navegador?
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isErasing}
                            onClick={() => {
                              void handleConfirmErase();
                            }}
                            className="border border-[#7a1818] bg-[#7a1818] px-3 py-1 text-xs font-bold text-[#f4ead2] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                          >
                            {isErasing ? 'Apagando...' : 'Sim, apagar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmEraseStep(false)}
                            className="border border-[#3a2819]/40 bg-[#f6ecd4] px-3 py-1 text-xs font-semibold text-[#181009] cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeLegalTab === 'terms' && (
                <>
                  <section className="space-y-1">
                    <h3 className="font-bold text-sm text-[#181009]">
                      1. Uso Gratuito
                    </h3>
                    <p>
                      Disponibilizado gratuitamente para uso pessoal em mesas de RPG, sem fins
                      lucrativos ou cobrança.
                    </p>
                  </section>

                  <section className="space-y-1">
                    <h3 className="font-bold text-sm text-[#181009]">
                      2. Conteúdo do Usuário
                    </h3>
                    <p>
                      Textos, habilidades personalizadas e imagens carregadas permanecem apenas no seu
                      dispositivo e sob sua responsabilidade, observando a legislação aplicável
                      (Lei nº 12.965/2014 e Lei nº 9.610/1998).
                    </p>
                  </section>

                  <section className="space-y-1">
                    <h3 className="font-bold text-sm text-[#181009]">
                      3. Garantias e Backups
                    </h3>
                    <p>
                      Fornecido no estado em que se encontra (<em>as is</em>), sem garantias. Limpar
                      os dados do navegador apaga as fichas do IndexedDB; faça backup periódico usando{' '}
                      <strong>Exportar .JSON</strong>.
                    </p>
                  </section>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
