'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  BarChart3, 
  TrendingUp, 
  Percent, 
  Users, 
  ShoppingBag, 
  ShoppingCart, 
  Download, 
  RefreshCw 
} from 'lucide-react';

export default function RelatoriosFinanceirosPage() {
  const [tab, setTab] = useState<'margens' | 'vendedores' | 'clientes' | 'compras'>('margens');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async (reportType = tab) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/financeiro/relatorios?type=${reportType}`);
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
    fetchReport(tab);
  }, [tab]);

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <BarChart3 className="w-7 h-7 text-indigo-600" />
              Relatórios Gerenciais & Análise de Margens
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Rentabilidade real, custos dos produtos (CMV), margens brutas e performance comercial.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/api/financeiro/exportar?type=receber"
              className="inline-flex items-center gap-2 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 transition shadow-xs"
              download
            >
              <Download className="w-4 h-4 text-slate-500" />
              Exportar CSV
            </a>

            <button
              onClick={() => fetchReport()}
              className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition hover:bg-slate-50 shadow-xs cursor-pointer"
              title="Recarregar dados"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Abas */}
        <div className="flex border-b border-slate-200 space-x-4 overflow-x-auto">
          {[
            { id: 'margens', label: 'Margem de Lucro por Pedido', icon: TrendingUp },
            { id: 'vendedores', label: 'Desempenho de Vendedores', icon: Users },
            { id: 'clientes', label: 'Financeiro por Cliente', icon: ShoppingBag },
            { id: 'compras', label: 'Compras e Suprimentos', icon: ShoppingCart },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`flex items-center gap-2 py-3 px-2 border-b-2 text-xs transition shrink-0 cursor-pointer ${
                  active
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Conteúdo Aba 1: Margens */}
        {tab === 'margens' && (
          <div className="space-y-4">
            {data?.summary && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Receita Total</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">{formatCurrency(data.summary.total_revenue)}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Custo Total (CMV)</div>
                  <div className="text-xl font-extrabold text-slate-700 mt-1">{formatCurrency(data.summary.total_cost)}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Margem Bruta</div>
                  <div className="text-xl font-extrabold text-emerald-600 mt-1">{formatCurrency(data.summary.total_margin)}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Rentabilidade Média</div>
                  <div className="text-xl font-extrabold text-indigo-600 mt-1">{data.summary.avg_margin_percentage}%</div>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Pedido</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4 text-right">Valor Venda</th>
                    <th className="py-3 px-4 text-right">Custo (CMV)</th>
                    <th className="py-3 px-4 text-right">Margem Bruta</th>
                    <th className="py-3 px-4 text-center">Margem %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-400">Calculando margens...</td></tr>
                  ) : !data?.orders || data.orders.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-400">Não há dados de vendas com margem.</td></tr>
                  ) : (
                    data.orders.map((o: any) => (
                      <tr key={o.order_id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-medium text-slate-900">{o.order_number}</td>
                        <td className="py-3 px-4 text-slate-700 font-medium">{o.customer_name}</td>
                        <td className="py-3 px-4 text-right font-medium text-slate-900">{formatCurrency(o.total)}</td>
                        <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(o.cost)}</td>
                        <td className="py-3 px-4 text-right font-extrabold text-emerald-600">{formatCurrency(o.gross_margin)}</td>
                        <td className="py-3 px-4 text-center font-bold text-indigo-600">{o.margin_percentage}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Conteúdo Aba 2: Vendedores */}
        {tab === 'vendedores' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Vendedor</th>
                  <th className="py-3 px-4 text-center">Pedidos</th>
                  <th className="py-3 px-4 text-right">Total Vendido</th>
                  <th className="py-3 px-4 text-right">Ticket Médio</th>
                  <th className="py-3 px-4 text-right">Margem Gerada</th>
                  <th className="py-3 px-4 text-right">Comissões Devidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Carregando relatório...</td></tr>
                ) : !Array.isArray(data) || data.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Nenhum vendedor encontrado.</td></tr>
                ) : (
                  data.map((v: any) => (
                    <tr key={v.seller_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-semibold text-slate-900">{v.seller_name}</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">{v.orders_count}</td>
                      <td className="py-3 px-4 text-right font-medium text-slate-900">{formatCurrency(v.total_sales)}</td>
                      <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(v.average_ticket)}</td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600">{formatCurrency(v.gross_margin)}</td>
                      <td className="py-3 px-4 text-right font-bold text-indigo-600">{formatCurrency(v.total_commissions)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Conteúdo Aba 3: Clientes */}
        {tab === 'clientes' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Código / Cliente</th>
                  <th className="py-3 px-4 text-center">Qtd. Compras</th>
                  <th className="py-3 px-4 text-right">Total Comprado (LTV)</th>
                  <th className="py-3 px-4 text-right">Total Liquidado</th>
                  <th className="py-3 px-4 text-right">Saldo Aberto</th>
                  <th className="py-3 px-4 text-right">Total Vencido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Carregando relatório...</td></tr>
                ) : !Array.isArray(data) || data.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Nenhum cliente com movimentação.</td></tr>
                ) : (
                  data.map((c: any) => (
                    <tr key={c.customer_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.customer_name}</div>
                        <div className="text-xs font-mono text-slate-500">{c.customer_code} - {c.document}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700">{c.orders_count}</td>
                      <td className="py-3 px-4 text-right font-medium text-slate-900">{formatCurrency(c.total_bought)}</td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-600">{formatCurrency(c.total_received)}</td>
                      <td className="py-3 px-4 text-right font-semibold text-amber-600">{formatCurrency(c.total_open)}</td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600">{formatCurrency(c.total_overdue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Conteúdo Aba 4: Compras */}
        {tab === 'compras' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Pedido Compra</th>
                  <th className="py-3 px-4">Fornecedor</th>
                  <th className="py-3 px-4 text-center">Qtd. Itens</th>
                  <th className="py-3 px-4 text-right">Frete</th>
                  <th className="py-3 px-4 text-right">Total da Compra</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Carregando relatório...</td></tr>
                ) : !Array.isArray(data) || data.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">Nenhuma compra registrada.</td></tr>
                ) : (
                  data.map((p: any) => (
                    <tr key={p.purchase_id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">{p.order_number}</td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{p.supplier_name}</td>
                      <td className="py-3 px-4 text-center text-slate-600 font-medium">{p.items_count}</td>
                      <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(p.freight)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(p.total)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
