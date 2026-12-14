'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ShoppingBag, 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  Clock, 
  PackageCheck, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  TrendingUp,
  Boxes
} from 'lucide-react';

interface SalesOrderSummary {
  id: string;
  order_number: string;
  order_date: string;
  customer_name: string;
  customer_document: string;
  seller_name: string;
  warehouse_name: string;
  status: string;
  subtotal: number;
  discount: number;
  freight: number;
  total: number;
  items_count: number;
  total_units: number;
  created_at: string;
}

interface DashboardStats {
  pedidosHoje: number;
  pedidosMes: number;
  rascunhos: number;
  aguardandoAprovacao: number;
  aguardandoSeparacao: number;
  pedidosCancelados: number;
  valorTotalAprovado: number;
  ticketMedio: number;
  clientesAtivos: number;
}

export default function VendasPage() {
  const [orders, setOrders] = useState<SalesOrderSummary[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const [resOrders, resStats] = await Promise.all([
        fetch(`/api/vendas?${params.toString()}`),
        fetch('/api/vendas/dashboard'),
      ]);

      if (resOrders.ok) {
        const dOrders = await resOrders.json();
        setOrders(dOrders.orders || []);
      }
      if (resStats.ok) {
        const dStats = await resStats.json();
        setStats(dStats);
      }
    } catch (err) {
      console.error('Erro ao buscar pedidos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AGUARDANDO_SEPARACAO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Boxes className="w-3 h-3" />
            Aguardando Separação (Reservado)
          </span>
        );
      case 'AGUARDANDO_APROVACAO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            Aguardando Aprovação
          </span>
        );
      case 'RASCUNHO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
            Rascunho
          </span>
        );
      case 'CANCELADO':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" />
            Cancelado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            {status}
          </span>
        );
    }
  };

  return (
    <AppLayout requiredPermission="SALES_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-7 h-7 text-[#FF5F15]" />
              Pedidos de Venda & Comercial
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Emissão de pedidos, aprovação comercial, reserva atômica de estoque e preparação para separação.
            </p>
          </div>
          <Link
            href="/vendas/novo"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-sm rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            Novo Pedido de Venda
          </Link>
        </div>

        {/* Dashboard Comercial Integrado (KPIs 100% Reais) */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Faturamento Aprovado</span>
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2 font-mono">
                R$ {stats.valorTotalAprovado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <span className="text-slate-500 text-xs mt-1 block">Pedidos confirmados no sistema</span>
            </div>

            <div 
              onClick={() => setStatusFilter(statusFilter === 'AGUARDANDO_SEPARACAO' ? 'all' : 'AGUARDANDO_SEPARACAO')}
              className={`bg-white border rounded-xl p-4 sm:p-5 shadow-xs cursor-pointer transition hover:border-blue-400 ${
                statusFilter === 'AGUARDANDO_SEPARACAO' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
              }`}
              title="Clique para filtrar por Aguardando Separação"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Aguardando Separação</span>
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Boxes className="w-5 h-5" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 mt-2">{stats.aguardandoSeparacao}</div>
              <span className="text-slate-500 text-xs mt-1 flex items-center justify-between">
                <span>Estoque reservado</span>
                <span className="text-[10px] text-blue-600 font-bold underline">
                  {statusFilter === 'AGUARDANDO_SEPARACAO' ? 'Remover filtro' : 'Filtrar'}
                </span>
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Pedidos no Mês</span>
                <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{stats.pedidosMes}</div>
              <span className="text-slate-500 text-xs mt-1 block">({stats.pedidosHoje} emitidos hoje)</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Ticket Médio</span>
                <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-amber-800 mt-2 font-mono">
                R$ {stats.ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <span className="text-slate-500 text-xs mt-1 block">Média por pedido aprovado</span>
            </div>
          </div>
        )}

        {/* Barra de Filtros */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 shadow-xs">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por número (PV-000001), cliente ou vendedor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg border border-slate-200 transition-colors cursor-pointer"
            >
              Buscar
            </button>
          </form>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg px-3 py-2 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            >
              <option value="all">Todos os Status</option>
              <option value="RASCUNHO">Rascunho</option>
              <option value="AGUARDANDO_APROVACAO">Aguardando Aprovação</option>
              <option value="AGUARDANDO_SEPARACAO">Aguardando Separação (Reservado)</option>
              <option value="CANCELADO">Cancelados</option>
            </select>
          </div>
        </div>

        {/* Tabela de Pedidos */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando pedidos de venda...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <ShoppingBag className="w-12 h-12 text-slate-400 mx-auto" />
              <p className="text-base font-semibold text-slate-800">Nenhum pedido de venda encontrado</p>
              <p className="text-sm text-slate-500">Crie seu primeiro pedido comercial para reservar estoque.</p>
              <Link
                href="/vendas/novo"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white text-sm font-bold rounded-lg transition-colors mt-2 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Criar Pedido de Venda
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Número / Data</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Vendedor</th>
                    <th className="py-3 px-4">Depósito</th>
                    <th className="py-3 px-4">Itens / Qtd</th>
                    <th className="py-3 px-4">Valor Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-blue-600">{o.order_number}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{o.order_date}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{o.customer_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{o.customer_document}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 font-medium">
                        {o.seller_name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {o.warehouse_name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">{o.items_count} itens</span>
                        <span className="text-slate-400 block">({o.total_units} un)</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        R$ {o.total.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        {getStatusBadge(o.status)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/vendas/${o.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors border border-slate-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
