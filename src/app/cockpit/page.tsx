'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ShieldCheck, 
  History, 
  Smartphone, 
  TrendingDown, 
  Clock, 
  MapPin, 
  Globe, 
  Bell, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  RefreshCw,
  Lock,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight
} from 'lucide-react';
import { SystemPillarsCockpit, StockLedgerEvent } from '@/lib/db/types';
import { QuickOperationModal } from '@/components/estoque/QuickOperationModal';

export default function CockpitPillarsPage() {
  const [loading, setLoading] = useState(true);
  const [cockpit, setCockpit] = useState<SystemPillarsCockpit | null>(null);
  const [ledgerEvents, setLedgerEvents] = useState<StockLedgerEvent[]>([]);
  const [isQuickOpOpen, setIsQuickOpOpen] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [resCockpit, resLedger] = await Promise.all([
        fetch('/api/cockpit/pilares'),
        fetch('/api/estoque/ledger?limit=6')
      ]);

      if (resCockpit.ok) {
        const cData = await resCockpit.json();
        setCockpit(cData);
      }

      if (resLedger.ok) {
        const lData = await resLedger.json();
        setLedgerEvents(lData.events || []);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do cockpit:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getPillarIcon = (icone: string) => {
    switch (icone) {
      case 'ShieldCheck': return ShieldCheck;
      case 'History': return History;
      case 'Smartphone': return Smartphone;
      case 'TrendingDown': return TrendingDown;
      case 'Clock': return Clock;
      case 'MapPin': return MapPin;
      case 'Globe': return Globe;
      default: return Bell;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-4 pb-6">
        {/* CABEÇALHO DO PAINEL DE ACURACIDADE */}
        <div className="p-4 rounded-xl bg-white border border-slate-200 relative overflow-hidden shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] uppercase tracking-wider border border-slate-200 inline-flex items-center gap-1 mb-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> Auditoria & Conformidade
              </span>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                Acuracidade & Auditoria de Estoque
              </h1>
              <p className="text-slate-500 text-xs mt-0.5">
                Saldo por armazém, contagens físicas, histórico de movimentações e alertas reais.
              </p>
            </div>

            <div className="shrink-0 flex items-center gap-3">
              <button
                onClick={() => setIsQuickOpOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition active:scale-[0.98] cursor-pointer"
                title="Lançamento Rápido de Estoque (3 Cliques)"
              >
                <Zap className="w-3.5 h-3.5 text-white" />
                <span>+ Lançamento Rápido</span>
              </button>
              <button
                onClick={loadData}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 border border-slate-200 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Atualizar Indicadores</span>
              </button>
            </div>
          </div>
        </div>

        {/* ALERTAS ATIVOS PRIORIZADOS */}
        {cockpit && cockpit.alertas_ativos.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Bell className="w-4 h-4 text-orange-600" />
                Alertas Operacionais em Tempo Real
              </h3>
              <span className="text-[11px] text-slate-500">
                {cockpit.alertas_ativos.length} ocorrências monitoradas
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {cockpit.alertas_ativos.map((alerta, idx) => (
                <Link
                  key={idx}
                  href={alerta.href}
                  className="p-3 rounded-xl bg-slate-50/80 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 transition flex items-center justify-between gap-3 group shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      alerta.urgencia === 'ALTA' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'
                    }`} />
                    <span className="text-xs text-slate-800 font-semibold truncate">
                      {alerta.mensagem}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-orange-600 shrink-0 transition" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* INDICADORES OPERACIONAIS DO SISTEMA */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              Indicadores de Saúde Operacional & Estoque
            </h2>
            <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 shadow-xs">
              {cockpit?.saude_global_percent}% de Conformidade Global
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {cockpit?.pilares.map((pilar) => {
              const Icon = getPillarIcon(pilar.icone_tipo);
              const isExcelente = pilar.status === 'EXCELENTE';

              return (
                <Link
                  key={pilar.id}
                  href={pilar.href}
                  className="bg-white rounded-xl border border-slate-200 hover:border-blue-300 p-3 transition shadow-xs flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-orange-600">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isExcelente 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {pilar.status_label}
                      </span>
                    </div>

                    <h3 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 transition">
                      {pilar.numero}. {pilar.titulo}
                    </h3>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {pilar.subtitulo}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono text-[10px] truncate">
                      {pilar.metrica_chave}
                    </span>
                    <span className="text-orange-600 font-bold flex items-center gap-0.5 text-[10px] shrink-0 ml-1">
                      Abrir <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* FEED DO LIVRO-RAZÃO: AUDITORIA E RASTREABILIDADE */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                Livro-Razão de Movimentações
              </h3>
              <p className="text-[11px] text-slate-500">
                Cada alteração de saldo registra produto, quantidade, operador, motivo e hash de auditoria.
              </p>
            </div>

            <Link
              href="/estoque/rastreabilidade"
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-1 transition shrink-0"
            >
              Ver Todas <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {ledgerEvents.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <History className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-700">Nenhum evento de movimentação registrado ainda.</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Os registros aparecerão aqui automaticamente conforme entradas, saídas ou ajustes forem lançados.
              </p>
            </div>
          ) : (
          <div className="space-y-2">
            {ledgerEvents.map((evt) => {
              const isEntrada = evt.sinal === '+';
              const isNeutro = evt.sinal === 'NEUTRO';

              return (
                <div 
                  key={evt.id}
                  className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-slate-300 transition flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-xs"
                >
                  {/* TIPO E PRODUTO */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      isEntrada 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-600' 
                        : isNeutro 
                        ? 'bg-blue-50 border-blue-300 text-blue-600' 
                        : 'bg-red-50 border-red-300 text-red-600'
                    }`}>
                      {isEntrada ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {evt.product_nome}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                          {evt.tipo_label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="font-mono text-slate-700 font-bold">{evt.data_formatada}</span>
                        <span>•</span>
                        <span>Operador: <strong className="text-slate-900">{evt.user_nome}</strong></span>
                        <span>•</span>
                        <span>Origem: {evt.origem_nome}</span>
                      </div>
                    </div>
                  </div>

                  {/* QUANTIDADE, DOCUMENTO E HASH */}
                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 border-t md:border-t-0 border-slate-200 pt-2 md:pt-0">
                    {/* QUANTIDADE COM SINAL */}
                    <div className="text-right">
                      <span className={`text-sm font-black ${
                        isEntrada ? 'text-emerald-600' : isNeutro ? 'text-blue-600' : 'text-red-600'
                      }`}>
                        {isNeutro ? '' : evt.sinal}{evt.quantidade} {evt.unidade}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono block">
                        Saldo: {evt.saldo_anterior} ➔ {evt.saldo_posterior}
                      </span>
                    </div>

                    {/* HASH E ID DO EVENTO */}
                    <div className="text-right hidden sm:block">
                      <span className="text-[10px] text-slate-700 font-mono block font-bold">
                        {evt.event_number}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono block" title="Hash criptográfico imutável">
                        SHA: {evt.hash_auditoria}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>

        {/* MODAL DE OPERAÇÃO RÁPIDA (PONTO 9) */}
        <QuickOperationModal
          isOpen={isQuickOpOpen}
          onClose={() => setIsQuickOpOpen(false)}
          onSuccess={loadData}
        />
      </div>
    </AppLayout>
  );
}
