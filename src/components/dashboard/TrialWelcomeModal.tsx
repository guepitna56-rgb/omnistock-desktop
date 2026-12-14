'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  X, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  Boxes, 
  Barcode, 
  Truck, 
  ShieldCheck, 
  ArrowRight,
  PlayCircle
} from 'lucide-react';
import { useAuth } from '@/components/layout/AppLayout';

interface TrialWelcomeModalProps {
  /**
   * Intervalo em segundos entre cada disparo recorrente do pop-up.
   * Padrão: 30 segundos conforme solicitado.
   */
  intervalSeconds?: number;
  /**
   * Tempo em segundos para o primeiro disparo assim que a tela abre.
   * Padrão: 6 segundos para garantir visualização ágil na primeira visita.
   */
  initialDelaySeconds?: number;
}

export function TrialWelcomeModal({ 
  intervalSeconds = 30,
  initialDelaySeconds = 6
}: TrialWelcomeModalProps) {
  const { user, organization, trial } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(initialDelaySeconds);

  // Evita inconsistências de hidratação SSR
  useEffect(() => {
    setMounted(true);
    // Suporte a teste imediato via query param ?popup=true
    if (typeof window !== 'undefined' && window.location.search.includes('popup=true')) {
      setIsOpen(true);
    }
  }, []);

  // Manipulador para fechar o pop-up e reiniciar a contagem de 30 segundos
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSecondsRemaining(intervalSeconds);
  }, [intervalSeconds]);

  // Gerenciamento do ciclo de 30 segundos
  useEffect(() => {
    if (!mounted || isOpen) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsOpen(true);
          return intervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [mounted, isOpen, intervalSeconds]);

  // Fechamento com tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Previne rolagem de fundo enquanto o modal está ativo
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!mounted) return null;

  // Bloqueio rigoroso: Jamais exibir pop-up de trial para contas de clientes autenticados ou modo de demonstração
  if (user || organization) {
    return null;
  }

  const daysLeft = trial?.days_left ?? 14;
  const formattedEndsAt = trial?.ends_at ? new Date(trial.ends_at).toLocaleDateString('pt-BR') : null;
  const companyName = 'sua distribuidora';
  const isLogged = false;

  return (
    <>
      {/* Pill Discreto de Telemetria / Teste Rápido (Visível em Mobile e Desktop no Canto Inferior) */}
      <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/95 hover:bg-slate-900 border border-orange-500/30 text-[11px] text-slate-200 shadow-xl backdrop-blur-md transition group select-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
        <span className="hidden xs:inline">Teste Grátis: <strong>14 Dias</strong></span>
        <span className="hidden xs:inline text-slate-500">•</span>
        <span className="text-slate-300">
          Pop-up em <strong className="text-amber-400 tabular-nums">{secondsRemaining}s</strong>
        </span>
        <button
          onClick={() => {
            setIsOpen(true);
            setSecondsRemaining(intervalSeconds);
          }}
          className="ml-1 text-[10px] text-[#FF7A38] hover:text-white font-bold underline underline-offset-2 transition active:scale-95 cursor-pointer whitespace-nowrap"
          title="Abrir pop-up agora sem aguardar o intervalo"
        >
          abrir
        </button>
      </div>

      {/* POP-UP / MODAL PRINCIPAL */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="trial-modal-title"
        >
          <div 
            className="w-full max-w-2xl bg-[#0B1528] border border-slate-700/80 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] sm:max-h-[88vh] animate-in zoom-in-95 duration-200 ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* TOPO COM FOTOGRAFIA EDITORIAL REAL (SEM AI-SLOP) */}
            <div className="relative w-full h-44 sm:h-52 bg-slate-900 shrink-0 overflow-hidden border-b border-slate-800">
              <Image
                src="/omnistock-trial-modal.jpg"
                alt="Operação de estoque e armazém em centro de distribuição com sistema OmniStock"
                fill
                priority
                className="object-cover object-center filter brightness-[0.80] contrast-[1.08]"
                sizes="(max-width: 768px) 100vw, 680px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1528] via-[#0B1528]/45 to-black/40" />

              {/* Botão de Fechar no Canto Superior Direito */}
              <button
                onClick={handleClose}
                className="absolute top-3 right-3 z-20 p-2 rounded-xl bg-black/60 hover:bg-black/90 text-slate-300 hover:text-white border border-white/10 transition active:scale-95 cursor-pointer"
                aria-label="Fechar mensagem de teste gratuito"
                title="Fechar e continuar testando"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Badges Flutuantes sobre a Fotografia */}
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-orange-500/25 border border-orange-500/50 text-[#FF7A38] backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF5F15]" />
                  <span>{daysLeft} Dias de Teste Grátis</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 backdrop-blur-md">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{formattedEndsAt ? `Válido até ${formattedEndsAt}` : 'Sem Cartão de Crédito'}</span>
                </span>
              </div>

              {/* Texto de Impacto na Base da Fotografia */}
              <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-5 sm:right-5 z-10 pr-2">
                <span className="text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-widest block mb-0.5">
                  Acesso Completo Habilitado • {companyName}
                </span>
                <h2 
                  id="trial-modal-title"
                  className="text-lg sm:text-2xl font-black text-white tracking-tight leading-snug drop-shadow-sm"
                >
                  Você recebeu 14 dias de teste grátis no OmniStock
                </h2>
              </div>
            </div>

            {/* CORPO DO MODAL — ESCRITA HUMANA E OPERACIONAL (ANTI-AI-SLOP) */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-slate-200">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Todos os 5 módulos do sistema estão 100% liberados para a sua equipe operar em ambiente real.
                Você pode cadastrar produtos, bipar códigos de barras pela câmera do celular, separar pedidos e emitir romaneios sem travas ou custos ocultos.
              </p>

              {/* Matriz dos 4 Pilares de Operação Liberados */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 text-[#FF5F15] flex items-center justify-center shrink-0 mt-0.5">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Controle de Estoque Físico</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Endereçamento por rua, bloco e prateleira com auditoria no livro-razão imutável.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Barcode className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Coletor Mobile no Celular</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Bipagem de EAN-13 e DUN-14 direto na câmera de qualquer smartphone da equipe.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Separação WMS & Conferência Cega</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Elimine erros de expedição antes que a mercadoria saia para a rota de entrega.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/90 flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Prevenção de Ruptura & Compras</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Ponto de reposição automático com cálculo de consumo médio diário.
                    </p>
                  </div>
                </div>
              </div>

              {/* Garantia Operacional / Caixa de Segurança */}
              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Seus dados ficam 100% preservados:</strong> tudo o que você cadastrar durante estes 14 dias permanece ativo e seguro na sua conta.
                </span>
              </div>
            </div>

            {/* BARRA DE AÇÃO INFERIOR */}
            <div className="px-4 py-3.5 sm:px-6 bg-[#08101E] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] text-slate-400 text-center sm:text-left">
                <span className="text-slate-400">Ciclo do lembrete:</span>{' '}
                <span className="text-amber-400 font-medium">notificação a cada 30 segundos</span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-700 hover:border-slate-600 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition active:scale-95 cursor-pointer"
                >
                  {isLogged ? 'Continuar no Painel' : 'Continuar Navegando'}
                </button>

                {isLogged ? (
                  <Link
                    href="/estoque"
                    onClick={handleClose}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-500/20 transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Ver Estoque</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    href="/cadastro"
                    onClick={handleClose}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-500/20 transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Iniciar 14 Dias Grátis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
