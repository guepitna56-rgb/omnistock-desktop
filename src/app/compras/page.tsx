'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ShoppingCart, 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Truck, 
  Package, 
  ChevronLeft, 
  ChevronRight, 
  Loader2,
  DollarSign,
  Building2,
  Eye,
  Calendar,
  TrendingDown
} from 'lucide-react';
import { PurchaseOrderStatus } from '@/lib/db/types';

interface PurchaseOrderItem {
  id: string;
  order_number: string;
  supplier_id: string;
  fornecedor_nome: string;
  warehouse_id: string;
  deposito_nome: string;
  status: PurchaseOrderStatus;
  order_date: string;
  expected_delivery_date?: string;
  total: number;
  itens_count: number;
  total_quantidade_solicitada: number;
  total_quantidade_recebida: number;
  created_at: string;
}

interface PurchasesDashboardData {
  comprasEmAberto: number;
  aguardandoAprovacao: number;
  aguardandoRecebimento: number;
  recebimentosParciais: number;
  comprasRecebidas: number;
  valorTotalComprado: number;
  fornecedoresAtivos: number;
}

const STATUS_CONFIG: Record<PurchaseOrderStatus, { label: string; color: string }> = {
  RASCUNHO: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  AGUARDANDO_APROVACAO: { label: 'Aguardando Aprovação', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  APROVADO: { label: 'Aprovado', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  PEDIDO_ENVIADO: { label: 'Pedido Enviado', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  RECEBIMENTO_PARCIAL: { label: 'Recebimento Parcial', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  RECEBIDO: { label: 'Recebido Integral', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FINALIZADO: { label: 'Finalizado', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  CANCELADO: { label: 'Cancelado', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function ComprasPage() {
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrderItem[]>([]);
  const [dashboard, setDashboard] = useState<PurchasesDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '10',
      });
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const [resOrders, resDash] = await Promise.all([
        fetch(`/api/compras?${params.toString()}`),
        fetch('/api/compras/dashboard'),
      ]);

      if (resOrders.ok) {
        const data = await resOrders.json();
        setOrders(data.orders || []);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);
      }

      if (resDash.ok) {
        const dashData = await resDash.json();
        setDashboard(dashData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchOrders();
  };

  return (
    <AppLayout requiredPermission="PURCHASES_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ShoppingCart className="w-7 h-7 text-blue-600" />
              Pedidos de Compra
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Planejamento, emissão e acompanhamento de compras junto a fornecedores
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/compras/previsao"
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
            >
              <TrendingDown className="w-4 h-4" />
              Previsão de Ruptura & Cobertura
            </Link>
            {hasPermission('PURCHASES_CREATE') && (
              <Link
                href="/compras/novo"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Novo Pedido de Compra
              </Link>
            )}
          </div>
        </div>

        {/* KPIs Operacionais do Dashboard */}
        {dashboard && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div 
              onClick={() => {
                setStatusFilter('all');
                setPage(1);
              }}
              className={`bg-white p-4 rounded-xl border shadow-xs cursor-pointer transition hover:border-slate-400 ${
                statusFilter === 'all' ? 'border-slate-400 ring-2 ring-slate-400/20' : 'border-slate-200'
              }`}
              title="Clique para ver todos os pedidos"
            >
              <span className="text-xs font-semibold text-slate-500 uppercase block">Em Aberto</span>
              <span className="text-2xl font-bold text-slate-800">{dashboard.comprasEmAberto}</span>
            </div>
            <div 
              onClick={() => {
                setStatusFilter(statusFilter === 'AGUARDANDO_APROVACAO' ? 'all' : 'AGUARDANDO_APROVACAO');
                setPage(1);
              }}
              className={`bg-white p-4 rounded-xl border shadow-xs cursor-pointer transition hover:border-amber-400 ${
                statusFilter === 'AGUARDANDO_APROVACAO' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-200'
              }`}
              title="Clique para filtrar por Aguardando Aprovação"
            >
              <span className="text-xs font-semibold text-slate-500 uppercase block">Aguardando Aprovação</span>
              <span className="text-2xl font-bold text-amber-600">{dashboard.aguardandoAprovacao}</span>
            </div>
            <div 
              onClick={() => {
                setStatusFilter(statusFilter === 'APROVADO' ? 'all' : 'APROVADO');
                setPage(1);
              }}
              className={`bg-white p-4 rounded-xl border shadow-xs cursor-pointer transition hover:border-blue-400 ${
                statusFilter === 'APROVADO' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
              }`}
              title="Clique para filtrar por Aguardando Recebimento"
            >
              <span className="text-xs font-semibold text-slate-500 uppercase block">Aguardando Recebimento</span>
              <span className="text-2xl font-bold text-blue-600">{dashboard.aguardandoRecebimento}</span>
            </div>
            <div 
              onClick={() => {
                setStatusFilter(statusFilter === 'RECEBIMENTO_PARCIAL' ? 'all' : 'RECEBIMENTO_PARCIAL');
                setPage(1);
              }}
              className={`bg-white p-4 rounded-xl border shadow-xs cursor-pointer transition hover:border-orange-400 ${
                statusFilter === 'RECEBIMENTO_PARCIAL' ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200'
              }`}
              title="Clique para filtrar por Recebimento Parcial"
            >
              <span className="text-xs font-semibold text-slate-500 uppercase block">Recebimento Parcial</span>
              <span className="text-2xl font-bold text-orange-600">{dashboard.recebimentosParciais}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs col-span-2 lg:col-span-1">
              <span className="text-xs font-semibold text-slate-500 uppercase block">Total Comprado</span>
              <span className="text-xl font-bold text-emerald-700">
                R$ {dashboard.valorTotalComprado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        )}

        {/* Filtros e Busca */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por número do pedido (ex: PC-000001) ou nome do fornecedor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium rounded-lg transition-colors"
            >
              Filtrar
            </button>
          </form>

          <div className="flex items-center gap-2 text-sm text-slate-600 w-full md:w-auto">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="all">Todos os Status</option>
              <option value="RASCUNHO">Rascunho</option>
              <option value="AGUARDANDO_APROVACAO">Aguardando Aprovação</option>
              <option value="APROVADO">Aprovado</option>
              <option value="PEDIDO_ENVIADO">Pedido Enviado</option>
              <option value="RECEBIMENTO_PARCIAL">Recebimento Parcial</option>
              <option value="RECEBIDO">Recebido</option>
              <option value="FINALIZADO">Finalizado</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>
        </div>

        {/* Tabela de Compras */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando pedidos de compra...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center">
              <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">Nenhum pedido de compra encontrado</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
                {search || statusFilter !== 'all'
                  ? 'Nenhum pedido corresponde aos filtros aplicados.'
                  : 'Crie seu primeiro pedido de compra para reabastecer o estoque.'}
              </p>
              {hasPermission('PURCHASES_CREATE') && !search && statusFilter === 'all' && (
                <Link
                  href="/compras/novo"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Criar Pedido de Compra
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-medium text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4">Número</th>
                    <th className="py-3.5 px-4">Fornecedor</th>
                    <th className="py-3.5 px-4">Depósito</th>
                    <th className="py-3.5 px-4">Data do Pedido</th>
                    <th className="py-3.5 px-4 text-center">Itens</th>
                    <th className="py-3.5 px-4 text-right">Valor Total</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {orders.map((po) => {
                    const statusConfig = STATUS_CONFIG[po.status] || {
                      label: po.status,
                      color: 'bg-slate-100 text-slate-700',
                    };

                    return (
                      <tr key={po.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-900">{po.order_number}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{po.fornecedor_nome}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {po.deposito_nome}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {new Date(po.order_date).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="text-xs font-semibold text-slate-700">
                            {po.itens_count} produto(s)
                          </span>
                          <div className="text-[11px] text-slate-400">
                            {po.total_quantidade_recebida} de {po.total_quantidade_solicitada} un
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium text-slate-900">
                          R$ {po.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${statusConfig.color}`}
                          >
                            {statusConfig.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/compras/${po.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded-lg text-xs font-semibold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Detalhes
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginação */}
          {!loading && orders.length > 0 && (
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-sm">
              <span className="text-slate-500 text-xs">
                Total de <strong>{totalCount}</strong> compras registradas
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-slate-600 px-2">
                  Página {page} de {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
