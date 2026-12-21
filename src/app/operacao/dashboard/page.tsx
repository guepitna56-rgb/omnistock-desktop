'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Activity, 
  ListChecks, 
  CheckCircle2, 
  Truck, 
  AlertTriangle, 
  ArrowRight, 
  RefreshCw, 
  Clock, 
  CheckCircle,
  Package,
  TrendingUp,
  BarChart3
} from 'lucide-react';

interface WarehouseMetrics {
  aguardandoSeparacao: number;
  emSeparacao: number;
  separacaoPendencia: number;
  separadasHoje: number;
  aguardandoConferencia: number;
  emConferencia: number;
  conferenciaPendencia: number;
  conferidasHoje: number;
  aguardandoExpedicao: number;
  emExpedicao: number;
  expedidasHoje: number;
  totalExpedidas: number;
  totalDivergenciasAbertas: number;
  totalTarefasSeparacao: number;
  totalTarefasConferencia: number;
  totalRemessasExpedicao: number;
}

function WarehouseDashboardContent() {
  const [metrics, setMetrics] = useState<WarehouseMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/operacao/dashboard');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Erro ao carregar métricas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <AppLayout requiredPermission="OPERATION_HISTORY_VIEW">
      <div className="space-y-3.5 pb-5">
        {/* Topbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              Painel Operacional de Armazém & Expedição (WMS)
            </h1>
            <p className="text-slate-500 text-xs mt-1">
              Visão em tempo real da produtividade física: do picking ao despacho final de pedidos
            </p>
          </div>
          <button
            onClick={fetchMetrics}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition border border-slate-200 shadow-xs self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Atualizar Indicadores
          </button>
        </div>

        {loading || !metrics ? (
          <div className="p-16 text-center text-slate-500 bg-white border border-slate-200 rounded-xl shadow-xs">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Calculando métricas operacionais reais de armazém...
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Alerta de Divergências */}
            {metrics.totalDivergenciasAbertas > 0 && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <h3 className="text-xs font-bold text-rose-900">
                      Atenção: {metrics.totalDivergenciasAbertas} Divergência(s) Operacional(is) em Aberto
                    </h3>
                    <p className="text-xs text-rose-700 mt-0.5">
                      Existem pedidos com diferenças físicas de estoque, faltas ou avarias aguardando resolução do gestor.
                    </p>
                  </div>
                </div>
                <Link
                  href="/conferencia?status=PENDENCIA"
                  className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition shadow-xs shrink-0 self-start sm:self-auto"
                >
                  Ver Pendências
                </Link>
              </div>
            )}

            {/* Grid dos 3 Pilares Operacionais */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Pilar 1: Separação (Picking) */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <ListChecks className="w-5 h-5 text-blue-600" />
                      <h2 className="text-sm font-bold text-slate-900">Separação (Picking)</h2>
                    </div>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      Total: {metrics.totalTarefasSeparacao}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <Link href="/separacao" className="bg-slate-50 hover:bg-blue-50/60 p-3 rounded-lg border border-slate-100 hover:border-blue-200 transition group block">
                      <span className="text-xs text-slate-500 group-hover:text-blue-700 block">Aguardando</span>
                      <strong className="text-xl font-extrabold text-slate-900 group-hover:text-blue-600">{metrics.aguardandoSeparacao}</strong>
                    </Link>
                    <Link href="/separacao" className="bg-amber-50/60 hover:bg-amber-100/70 p-3 rounded-lg border border-amber-100 hover:border-amber-200 transition group block">
                      <span className="text-xs text-amber-700 block">Em Separação</span>
                      <strong className="text-xl font-extrabold text-amber-900">{metrics.emSeparacao}</strong>
                    </Link>
                    <Link href="/separacao" className="bg-rose-50/60 hover:bg-rose-100/70 p-3 rounded-lg border border-rose-100 hover:border-rose-200 transition group block">
                      <span className="text-xs text-rose-700 block">Divergências</span>
                      <strong className="text-xl font-extrabold text-rose-900">{metrics.separacaoPendencia}</strong>
                    </Link>
                    <Link href="/separacao" className="bg-emerald-50/60 hover:bg-emerald-100/70 p-3 rounded-lg border border-emerald-100 hover:border-emerald-200 transition group block">
                      <span className="text-xs text-emerald-700 block">Separadas Hoje</span>
                      <strong className="text-xl font-extrabold text-emerald-900">{metrics.separadasHoje}</strong>
                    </Link>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100">
                  <Link
                    href="/separacao"
                    className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 border border-blue-200"
                  >
                    Acessar Fila de Separação <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Pilar 2: Conferência (Checking) */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                      <h2 className="text-sm font-bold text-slate-900">Conferência (Checking)</h2>
                    </div>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Total: {metrics.totalTarefasConferencia}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <Link href="/conferencia" className="bg-slate-50 hover:bg-indigo-50/60 p-3 rounded-lg border border-slate-100 hover:border-indigo-200 transition group block">
                      <span className="text-xs text-slate-500 group-hover:text-indigo-700 block">Aguardando</span>
                      <strong className="text-xl font-extrabold text-slate-900 group-hover:text-indigo-600">{metrics.aguardandoConferencia}</strong>
                    </Link>
                    <Link href="/conferencia" className="bg-amber-50/60 hover:bg-amber-100/70 p-3 rounded-lg border border-amber-100 hover:border-amber-200 transition group block">
                      <span className="text-xs text-amber-700 block">Em Validação</span>
                      <strong className="text-xl font-extrabold text-amber-900">{metrics.emConferencia}</strong>
                    </Link>
                    <Link href="/conferencia?status=PENDENCIA" className="bg-rose-50/60 hover:bg-rose-100/70 p-3 rounded-lg border border-rose-100 hover:border-rose-200 transition group block" title="Ver conferências com pendência/divergência">
                      <span className="text-xs text-rose-700 block">Divergências</span>
                      <strong className="text-xl font-extrabold text-rose-900">{metrics.conferenciaPendencia}</strong>
                    </Link>
                    <Link href="/conferencia" className="bg-emerald-50/60 hover:bg-emerald-100/70 p-3 rounded-lg border border-emerald-100 hover:border-emerald-200 transition group block">
                      <span className="text-xs text-emerald-700 block">Conferidas Hoje</span>
                      <strong className="text-xl font-extrabold text-emerald-900">{metrics.conferidasHoje}</strong>
                    </Link>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100">
                  <Link
                    href="/conferencia"
                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 border border-indigo-200"
                  >
                    Acessar Fila de Conferência <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Pilar 3: Expedição (Shipping) */}
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Truck className="w-5 h-5 text-emerald-600" />
                      <h2 className="text-sm font-bold text-slate-900">Expedição (Shipping)</h2>
                    </div>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Total: {metrics.totalRemessasExpedicao}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <Link href="/expedicao" className="bg-slate-50 hover:bg-emerald-50/60 p-3 rounded-lg border border-slate-100 hover:border-emerald-200 transition group block">
                      <span className="text-xs text-slate-500 group-hover:text-emerald-700 block">Aguardando</span>
                      <strong className="text-xl font-extrabold text-slate-900 group-hover:text-emerald-600">{metrics.aguardandoExpedicao}</strong>
                    </Link>
                    <Link href="/expedicao" className="bg-amber-50/60 hover:bg-amber-100/70 p-3 rounded-lg border border-amber-100 hover:border-amber-200 transition group block">
                      <span className="text-xs text-amber-700 block">Em Preparação</span>
                      <strong className="text-xl font-extrabold text-amber-900">{metrics.emExpedicao}</strong>
                    </Link>
                    <Link href="/expedicao" className="bg-emerald-50/60 hover:bg-emerald-100/70 p-3 rounded-lg border border-emerald-100 hover:border-emerald-200 transition group block">
                      <span className="text-xs text-emerald-700 block">Expedidos Hoje</span>
                      <strong className="text-xl font-extrabold text-emerald-900">{metrics.expedidasHoje}</strong>
                    </Link>
                    <Link href="/expedicao" className="bg-blue-50/60 hover:bg-blue-100/70 p-3 rounded-lg border border-blue-100 hover:border-blue-200 transition group block">
                      <span className="text-xs text-blue-700 block">Total Expedidos</span>
                      <strong className="text-xl font-extrabold text-blue-900">{metrics.totalExpedidas}</strong>
                    </Link>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100">
                  <Link
                    href="/expedicao"
                    className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 border border-emerald-200"
                  >
                    Acessar Fila de Expedição <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Ciclo Completo da Operação */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                Ciclo do Pedido de Venda no Armazém da Distribuidora
              </h2>
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-center">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">1. Aprovado</span>
                  <span className="text-xs font-semibold text-blue-700">Reserva de Estoque</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 mx-auto hidden md:block" />
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">2. Separação</span>
                  <span className="text-xs font-semibold text-blue-700">Coleta com Leitor</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 mx-auto hidden md:block" />
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">3. Conferência</span>
                  <span className="text-xs font-semibold text-indigo-700">Validação Cega</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 mx-auto hidden md:block" />
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">4. Expedição</span>
                  <span className="text-xs font-semibold text-emerald-700">Saída Física Real</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 mx-auto hidden md:block" />
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex-1">
                  <span className="text-[10px] text-slate-500 block uppercase font-bold">5. Finalizado</span>
                  <span className="text-xs font-semibold text-emerald-700">Ciclo Concluído</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function WarehouseDashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <WarehouseDashboardContent />
    </Suspense>
  );
}
