'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  AlertTriangle, 
  Search, 
  Users, 
  Clock, 
  Phone, 
  FileText,
  DollarSign,
  RefreshCw 
} from 'lucide-react';

export default function InadimplenciaPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchDefaulting = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/financeiro/inadimplencia');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDefaulting();
  }, []);

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const filtered = (data?.customers || []).filter((c: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.customer_name.toLowerCase().includes(s) ||
      c.customer_code.toLowerCase().includes(s) ||
      c.document.includes(s)
    );
  });

  const brackets = data?.summary?.brackets || {};

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <AlertTriangle className="w-7 h-7 text-rose-600" />
              Gestão de Inadimplência & Títulos Vencidos
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Aging de títulos em atraso segmentados por faixa de tempo para ação de cobrança.
            </p>
          </div>

          <button
            onClick={fetchDefaulting}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition hover:bg-slate-50 shadow-xs self-start cursor-pointer"
            title="Recarregar dados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-rose-600' : ''}`} />
          </button>
        </div>

        {/* Resumo de Faixas de Atraso (Aging List) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: '1-7 dias', color: 'border-amber-200 bg-amber-50/40 text-amber-800' },
            { label: '8-15 dias', color: 'border-amber-300 bg-amber-50/70 text-amber-900' },
            { label: '16-30 dias', color: 'border-orange-300 bg-orange-50/70 text-orange-900' },
            { label: '31-60 dias', color: 'border-rose-200 bg-rose-50/60 text-rose-800' },
            { label: '61-90 dias', color: 'border-rose-300 bg-rose-50 text-rose-900' },
            { label: '+90 dias', color: 'border-rose-400 bg-rose-100/70 text-rose-950 font-black' },
          ].map((b) => {
            const item = brackets[b.label] || { count: 0, amount: 0 };
            return (
              <div key={b.label} className={`border ${b.color} rounded-xl p-3.5 shadow-xs bg-white`}>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{b.label}</div>
                <div className="mt-2 text-base font-extrabold text-slate-900">{formatCurrency(item.amount)}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.count} títulos</div>
              </div>
            );
          })}
        </div>

        {/* Resumo Total */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase font-bold">Total em Atraso</span>
              <div className="text-2xl font-extrabold text-rose-600">
                {loading ? '...' : formatCurrency(data?.summary?.total_overdue_amount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 text-sm text-slate-600">
            <div>
              <span className="text-slate-500 text-xs block font-medium">Clientes Inadimplentes:</span>
              <span className="font-extrabold text-slate-900 text-base">{data?.summary?.total_defaulting_customers || 0}</span>
            </div>
            <div>
              <span className="text-slate-500 text-xs block font-medium">Total de Títulos Vencidos:</span>
              <span className="font-extrabold text-slate-900 text-base">{data?.summary?.total_overdue_titles || 0}</span>
            </div>
          </div>
        </div>

        {/* Busca */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, documento ou código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 shadow-xs"
          />
        </div>

        {/* Tabela de Inadimplência */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Contato</th>
                  <th className="py-3 px-4 text-center">Títulos Vencidos</th>
                  <th className="py-3 px-4 text-right">Valor Vencido</th>
                  <th className="py-3 px-4 text-center">Maior Atraso</th>
                  <th className="py-3 px-4 text-center">Faixa de Risco</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      Calculando inadimplência...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-emerald-600 font-semibold">
                      Nenhum cliente inadimplente encontrado. A carteira está em dia!
                    </td>
                  </tr>
                ) : (
                  filtered.map((c: any) => (
                    <tr key={c.customer_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {c.customer_code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.customer_name}</div>
                        <div className="text-xs text-slate-500">{c.document}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 flex items-center gap-1.5 mt-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {c.phone || 'Sem telefone'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {c.overdue_count}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600">
                        {formatCurrency(c.total_overdue_amount)}
                      </td>
                      <td className="py-3 px-4 text-center text-xs font-bold text-rose-600">
                        {c.max_days_overdue} dias
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          {c.aging_bracket}
                        </span>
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
