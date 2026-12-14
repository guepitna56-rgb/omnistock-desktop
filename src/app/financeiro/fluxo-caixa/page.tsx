'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  Wallet, 
  ArrowDownRight, 
  ArrowUpRight, 
  TrendingUp, 
  Calendar, 
  Clock, 
  RefreshCw 
} from 'lucide-react';

export default function FluxoCaixaPage() {
  const [cashFlow, setCashFlow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchCashFlow = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/financeiro/fluxo-caixa');
      if (res.ok) {
        const data = await res.json();
        setCashFlow(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCashFlow();
  }, []);

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Wallet className="w-7 h-7 text-indigo-600" />
              Fluxo de Caixa
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Segregação estrita entre regime de caixa (realizado) e projeções futuras (previsto).
            </p>
          </div>

          <button
            onClick={fetchCashFlow}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition hover:bg-slate-50 shadow-xs self-start cursor-pointer"
            title="Recarregar dados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>

        {/* Blocos de Visão: Realizado vs Previsto vs Projeção */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* 1. CAIXA REALIZADO */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Caixa Realizado
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">Efetivado</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <ArrowDownRight className="w-4 h-4 text-emerald-600" />
                  Recebimentos:
                </span>
                <span className="font-bold text-emerald-600">
                  {formatCurrency(cashFlow?.realized?.receipts)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-rose-600" />
                  Pagamentos:
                </span>
                <span className="font-bold text-rose-600">
                  {formatCurrency(cashFlow?.realized?.payments)}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-xs uppercase font-bold text-slate-600">Saldo Líquido Caixa:</span>
                <span className={`text-base font-extrabold ${(cashFlow?.realized?.net || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatCurrency(cashFlow?.realized?.net)}
                </span>
              </div>
            </div>
          </div>

          {/* 2. CAIXA PREVISTO */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                Caixa Previsto
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">Títulos em Aberto</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <ArrowDownRight className="w-4 h-4 text-amber-600" />
                  Entradas Previstas:
                </span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(cashFlow?.projected?.expected_receipts)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-amber-600" />
                  Saídas Previstas:
                </span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(cashFlow?.projected?.expected_payments)}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-xs uppercase font-bold text-slate-600">Resultado Previsto:</span>
                <span className={`text-base font-extrabold ${(cashFlow?.projected?.net || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatCurrency(cashFlow?.projected?.net)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. PROJEÇÃO ACUMULADA */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                Projeção Futura
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">Saldo + Previsto</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Saldo Atual (Realizado):</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(cashFlow?.summary?.current_balance)}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Variação Projetada:</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(cashFlow?.projected?.net)}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-xs uppercase font-bold text-indigo-700">Saldo Final Projetado:</span>
                <span className={`text-base font-extrabold ${(cashFlow?.summary?.total_projected_balance || 0) >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                  {formatCurrency(cashFlow?.summary?.total_projected_balance)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabela de Movimentação e Projeção Diária */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <h3 className="text-base font-bold text-slate-900">Evolução do Fluxo Financeiro por Data</h3>
            <span className="text-xs text-slate-500">Entradas e saídas agrupadas por data</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4 text-right">Realizado: Entradas</th>
                  <th className="py-3 px-4 text-right">Realizado: Saídas</th>
                  <th className="py-3 px-4 text-right">Previsto: Entradas</th>
                  <th className="py-3 px-4 text-right">Previsto: Saídas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Calculando fluxo de caixa...
                    </td>
                  </tr>
                ) : !cashFlow?.daily || cashFlow.daily.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Não há dados financeiros para o período selecionado.
                    </td>
                  </tr>
                ) : (
                  cashFlow.daily.map((d: any) => (
                    <tr key={d.date} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {new Date(d.date + 'T12:00:00Z').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-600">
                        {d.realized_in > 0 ? formatCurrency(d.realized_in) : '---'}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-600">
                        {d.realized_out > 0 ? formatCurrency(d.realized_out) : '---'}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 font-medium">
                        {d.projected_in > 0 ? formatCurrency(d.projected_in) : '---'}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 font-medium">
                        {d.projected_out > 0 ? formatCurrency(d.projected_out) : '---'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
