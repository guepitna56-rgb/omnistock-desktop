'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Activity, 
  Truck, 
  UserCheck, 
  FileSpreadsheet, 
  Route, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  RefreshCw,
  Plus,
  ArrowRight,
  TrendingUp,
  Percent
} from 'lucide-react';

export default function LogisticaDashboardPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/logistica/dashboard');
      if (res.ok) {
        setMetrics(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <AppLayout requiredPermission="DELIVERIES_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-7 h-7 text-blue-600" />
              Painel Operacional de Logística
            </h1>
            <p className="text-sm text-slate-500">
              Visão consolidada da operação de transporte, romaneios e entregas em tempo real
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchMetrics}
              className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition"
              title="Atualizar métricas"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <Link
              href="/romaneios/novo"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-xs transition text-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Romaneio
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : metrics ? (
          <div className="space-y-6">
            {/* Cards Principais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link 
                href="/romaneios/novo" 
                className="bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-5 shadow-xs transition group block"
                title="Criar novo Romaneio de Carga com pedidos aguardando"
              >
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold uppercase group-hover:text-amber-700 transition">Aguardando Logística</span>
                  <Truck className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-3xl font-bold text-slate-900">{metrics.pedidosAguardandoLogistica}</p>
                <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                  <span>Expedidos sem romaneio</span>
                  <span className="text-amber-700 font-bold group-hover:underline flex items-center gap-0.5">Gerar <ArrowRight className="w-3 h-3" /></span>
                </div>
              </Link>

              <Link 
                href="/rotas" 
                className="bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 shadow-xs transition group block"
                title="Visualizar rotas e entregas em andamento"
              >
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold uppercase group-hover:text-blue-700 transition">Rotas em Trânsito</span>
                  <Route className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-3xl font-bold text-blue-600">{metrics.rotasEmAndamento}</p>
                <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                  <span>{metrics.rotasPlanejadas} rota(s) planejada(s)</span>
                  <span className="text-blue-600 font-bold group-hover:underline flex items-center gap-0.5">Ver rotas <ArrowRight className="w-3 h-3" /></span>
                </div>
              </Link>

              <Link 
                href="/romaneios" 
                className="bg-white border border-slate-200 hover:border-emerald-400 rounded-xl p-5 shadow-xs transition group block"
                title="Visualizar romaneios e entregas concluídas"
              >
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold uppercase group-hover:text-emerald-700 transition">Entregas Realizadas Hoje</span>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-3xl font-bold text-emerald-700">{metrics.entregasRealizadasHoje}</p>
                <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                  <span>Total concluídas: {metrics.totalEntregasConcluidas}</span>
                  <span className="text-emerald-700 font-bold group-hover:underline flex items-center gap-0.5">Detalhes <ArrowRight className="w-3 h-3" /></span>
                </div>
              </Link>

              <Link 
                href="/rotas" 
                className="bg-white border border-slate-200 hover:border-indigo-400 rounded-xl p-5 shadow-xs transition group block"
                title="Acurácia de entregas e ocorrências"
              >
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold uppercase group-hover:text-indigo-700 transition">Taxa de Sucesso</span>
                  <Percent className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-3xl font-bold text-indigo-600">{metrics.taxaSucesso}%</p>
                <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                  <span>{metrics.ocorrenciasAbertas} ocorrência(s) em aberto</span>
                  <span className="text-indigo-600 font-bold group-hover:underline flex items-center gap-0.5">Ver <ArrowRight className="w-3 h-3" /></span>
                </div>
              </Link>
            </div>

            {/* Painel de Recursos e Frota */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Motoristas */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-blue-600" />
                    Status da Equipe de Motoristas
                  </h3>
                  <Link href="/motoristas" className="text-xs text-blue-600 hover:underline font-medium">
                    Ver todos
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Disponíveis</p>
                    <p className="text-xl font-bold text-emerald-700 mt-1">{metrics.motoristasDisponiveis}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Em Rota</p>
                    <p className="text-xl font-bold text-blue-600 mt-1">{metrics.motoristasEmRota}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Total Cadastrado</p>
                    <p className="text-xl font-bold text-slate-800 mt-1">{metrics.totalMotoristas}</p>
                  </div>
                </div>
              </div>

              {/* Veículos */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
                    <Truck className="w-5 h-5 text-purple-600" />
                    Status da Frota de Veículos
                  </h3>
                  <Link href="/veiculos" className="text-xs text-purple-600 hover:underline font-medium">
                    Ver todos
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Disponíveis</p>
                    <p className="text-xl font-bold text-emerald-700 mt-1">{metrics.veiculosDisponiveis}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Em Rota</p>
                    <p className="text-xl font-bold text-blue-600 mt-1">{metrics.veiculosEmRota}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Total na Frota</p>
                    <p className="text-xl font-bold text-slate-800 mt-1">{metrics.totalVeiculos}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Painel de Romaneios */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                  Operação de Romaneios de Carga
                </h3>
                <Link href="/romaneios" className="text-xs text-indigo-600 hover:underline font-medium">
                  Gerenciar Romaneios
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <Link href="/romaneios" className="bg-slate-50 hover:bg-amber-50/50 p-4 rounded-xl border border-slate-200/60 hover:border-amber-300 transition group block">
                  <p className="text-xs text-slate-500 uppercase font-semibold group-hover:text-amber-700">Em Rascunho</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{metrics.romaneiosRascunho}</p>
                </Link>
                <Link href="/romaneios" className="bg-slate-50 hover:bg-indigo-50/50 p-4 rounded-xl border border-slate-200/60 hover:border-indigo-300 transition group block">
                  <p className="text-xs text-slate-500 uppercase font-semibold group-hover:text-indigo-700">Fechados</p>
                  <p className="text-2xl font-bold text-indigo-600 mt-1">{metrics.romaneiosFechados}</p>
                </Link>
                <Link href="/romaneios" className="bg-slate-50 hover:bg-blue-50/50 p-4 rounded-xl border border-slate-200/60 hover:border-blue-300 transition group block">
                  <p className="text-xs text-slate-500 uppercase font-semibold group-hover:text-blue-700">Em Viagem / Rota</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">{metrics.romaneiosEmRota}</p>
                </Link>
                <Link href="/romaneios" className="bg-slate-50 hover:bg-emerald-50/50 p-4 rounded-xl border border-slate-200/60 hover:border-emerald-300 transition group block">
                  <p className="text-xs text-slate-500 uppercase font-semibold group-hover:text-emerald-700">Concluídos Hoje</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">{metrics.romaneiosConcluidosHoje}</p>
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
