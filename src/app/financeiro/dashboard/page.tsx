'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Calendar, 
  ArrowDownRight, 
  ArrowUpRight, 
  AlertTriangle, 
  Wallet, 
  Percent, 
  RefreshCw,
  ShoppingBag,
  ArrowRight
} from 'lucide-react';

export default function FinancialDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30D');

  const fetchDashboard = async (selectedPeriod = period) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/financeiro/dashboard?period=${selectedPeriod}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Erro ao carregar dashboard financeiro:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(period);
  }, [period]);

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  return (
    <AppLayout requiredModule="financeiro">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <DollarSign className="w-7 h-7 text-emerald-600" />
              Painel Financeiro & Faturamento
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Indicadores consolidados em tempo real baseados nos eventos comerciais e operacionais reais.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shadow-xs">
              <button
                onClick={() => setPeriod('HOJE')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                  period === 'HOJE' ? 'bg-white text-emerald-800 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hoje
              </button>
              <button
                onClick={() => setPeriod('7D')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                  period === '7D' ? 'bg-white text-emerald-800 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7 Dias
              </button>
              <button
                onClick={() => setPeriod('MES_ATUAL')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                  period === 'MES_ATUAL' ? 'bg-white text-emerald-800 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mês Atual
              </button>
              <button
                onClick={() => setPeriod('30D')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                  period === '30D' ? 'bg-white text-emerald-800 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Últimos 30 Dias
              </button>
            </div>

            <button
              onClick={() => fetchDashboard()}
              className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition hover:bg-slate-50 shadow-xs"
              title="Recarregar dados"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Cards Principais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Faturamento */}
          <Link 
            href="/vendas" 
            className="bg-white border border-slate-200 hover:border-emerald-300 rounded-xl p-5 shadow-xs transition group block"
            title="Ir para Pedidos de Venda"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-700 transition">Faturamento Bruto</span>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-slate-900">
                {loading ? '...' : formatCurrency(data?.faturamento)}
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span>{data?.totalPedidos || 0} pedidos aprovados</span>
                <span className="text-emerald-600 font-semibold text-[11px] group-hover:underline flex items-center gap-0.5">
                  Ver vendas <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>

          {/* Recebido */}
          <Link 
            href="/financeiro/fluxo-caixa" 
            className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 shadow-xs transition group block"
            title="Ir para Fluxo de Caixa"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-blue-700 transition">Total Recebido (Caixa)</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition">
                <ArrowDownRight className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-blue-600">
                {loading ? '...' : formatCurrency(data?.totalRecebido)}
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span>Recebimentos liquidados</span>
                <span className="text-blue-600 font-semibold text-[11px] group-hover:underline flex items-center gap-0.5">
                  Ver caixa <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>

          {/* A Receber em Aberto */}
          <Link 
            href="/financeiro/receber" 
            className="bg-white border border-slate-200 hover:border-amber-300 rounded-xl p-5 shadow-xs transition group block"
            title="Ir para Contas a Receber"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-700 transition">Contas a Receber</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-100 group-hover:bg-amber-600 group-hover:text-white transition">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-amber-600">
                {loading ? '...' : formatCurrency(data?.totalAReceber)}
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span className="text-rose-600 font-bold">{formatCurrency(data?.totalVencido)} vencidos</span>
                <span className="text-amber-600 font-semibold text-[11px] group-hover:underline flex items-center gap-0.5">
                  Ver títulos <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>

          {/* Contas a Pagar */}
          <Link 
            href="/financeiro/pagar" 
            className="bg-white border border-slate-200 hover:border-rose-300 rounded-xl p-5 shadow-xs transition group block"
            title="Ir para Contas a Pagar"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-rose-700 transition">Contas a Pagar</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600 border border-rose-100 group-hover:bg-rose-600 group-hover:text-white transition">
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-extrabold text-rose-600">
                {loading ? '...' : formatCurrency(data?.totalAPagar)}
              </div>
              <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span>{formatCurrency(data?.totalPago)} já pagos</span>
                <span className="text-rose-600 font-semibold text-[11px] group-hover:underline flex items-center gap-0.5">
                  Ver pagar <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* Linha 2: Indicadores Gerenciais e Rentabilidade */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Margem Bruta */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Margem Bruta (Vendas - Custos)</span>
              <Percent className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              {loading ? '...' : formatCurrency(data?.margemBruta)}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Rentabilidade Média:</span>
              <span className="font-extrabold text-emerald-600 text-sm">{data?.margemBrutaPercent || 0}%</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>Custo dos Produtos (CMV):</span>
              <span className="font-semibold text-slate-700">{formatCurrency(data?.cmv)}</span>
            </div>
          </div>

          {/* Despesas & Comissões */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Custos Operacionais</span>
              <TrendingDown className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              {loading ? '...' : formatCurrency((data?.despesasOperacionais || 0) + (data?.totalComissoes || 0))}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Despesas Operacionais:</span>
              <span className="font-semibold text-slate-700">{formatCurrency(data?.despesasOperacionais)}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>Comissões de Vendas:</span>
              <span className="font-semibold text-slate-700">{formatCurrency(data?.totalComissoes)}</span>
            </div>
          </div>

          {/* Resultado Operacional Estimado */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Resultado Operacional</span>
              <TrendingUp className="w-5 h-5 text-indigo-600" />
            </div>
            <div className={`text-2xl font-extrabold ${(data?.resultadoOperacional || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {loading ? '...' : formatCurrency(data?.resultadoOperacional)}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              Margem Bruta deduzida das despesas operacionais e comissões do período.
            </div>
          </div>
        </div>

        {/* Resumo Inadimplência e Atenção */}
        {data?.totalVencido > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-rose-900 text-sm">Alerta de Inadimplência</h4>
                <p className="text-xs text-rose-700 mt-0.5">
                  Existem {formatCurrency(data?.totalVencido)} em títulos vencidos ({data?.inadimplenciaPercent}% da carteira a receber).
                </p>
              </div>
            </div>
            <Link
              href="/financeiro/inadimplencia"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-xs shrink-0 text-center"
            >
              Ver Inadimplentes
            </Link>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
