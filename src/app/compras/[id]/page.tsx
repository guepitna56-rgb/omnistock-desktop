'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ShoppingCart, 
  ChevronLeft, 
  Building2, 
  Warehouse, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Send, 
  XCircle, 
  PackageCheck, 
  Loader2, 
  AlertCircle, 
  FileText,
  DollarSign,
  Package,
  History,
  ArrowRight
} from 'lucide-react';
import { PurchaseOrderStatus } from '@/lib/db/types';

interface PurchaseOrderDetailData {
  order: {
    id: string;
    order_number: string;
    supplier_id: string;
    fornecedor_nome: string;
    fornecedor_cnpj: string;
    warehouse_id: string;
    deposito_nome: string;
    status: PurchaseOrderStatus;
    order_date: string;
    expected_delivery_date?: string;
    notes?: string;
    subtotal: number;
    discount: number;
    freight: number;
    other_costs: number;
    total: number;
    created_by: string;
    approved_by?: string;
    approved_at?: string;
    created_at: string;
  };
  items: any[];
  receipts: any[];
  audit: any[];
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

function PurchaseOrderDetailContent() {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const router = useRouter();
  const { hasPermission } = useAuth();

  const [data, setData] = useState<PurchaseOrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/compras/${id}`);
      if (!res.ok) throw new Error('Falha ao carregar detalhes do pedido');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchOrderDetail();
  }, [id]);

  const handleApprove = async () => {
    if (!confirm('Deseja realmente APROVAR este pedido de compra?')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/compras/${id}/aprovar`, { method: 'POST' });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao aprovar pedido');
      }
      setMessage({ type: 'success', text: 'Pedido de compra aprovado com sucesso!' });
      fetchOrderDetail();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSend = async () => {
    if (!confirm('Deseja marcar este pedido como ENVIADO ao fornecedor?')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/compras/${id}/enviar`, { method: 'POST' });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao enviar pedido');
      }
      setMessage({ type: 'success', text: 'Pedido marcado como enviado!' });
      fetchOrderDetail();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    const motivo = prompt('Informe o motivo do cancelamento deste pedido:');
    if (!motivo) return;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/compras/${id}/cancelar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao cancelar pedido');
      }
      setMessage({ type: 'success', text: 'Pedido de compra cancelado com sucesso!' });
      fetchOrderDetail();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="PURCHASES_VIEW">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
          <p className="text-sm text-slate-500">Carregando detalhes do pedido de compra...</p>
        </div>
      </AppLayout>
    );
  }

  if (!data || !data.order) {
    return (
      <AppLayout requiredPermission="PURCHASES_VIEW">
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h2 className="text-lg font-semibold text-slate-800">Pedido não encontrado</h2>
          <Link href="/compras" className="mt-4 inline-flex items-center gap-2 text-blue-600 text-sm font-medium">
            <ChevronLeft className="w-4 h-4" /> Voltar para pedidos de compra
          </Link>
        </div>
      </AppLayout>
    );
  }

  const { order, items, receipts, audit } = data;
  const statusConfig = STATUS_CONFIG[order.status] || { label: order.status, color: 'bg-slate-100 text-slate-700' };

  const canApprove = (order.status === 'RASCUNHO' || order.status === 'AGUARDANDO_APROVACAO') && hasPermission('PURCHASES_APPROVE');
  const canSend = order.status === 'APROVADO' && hasPermission('PURCHASES_EDIT');
  const canReceive = (order.status === 'APROVADO' || order.status === 'PEDIDO_ENVIADO' || order.status === 'RECEBIMENTO_PARCIAL') && hasPermission('RECEIPTS_FINALIZE');
  const canCancel = (order.status === 'RASCUNHO' || order.status === 'AGUARDANDO_APROVACAO' || order.status === 'APROVADO') && hasPermission('PURCHASES_CANCEL');

  return (
    <AppLayout requiredPermission="PURCHASES_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link
              href="/compras"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors mt-1"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold font-mono text-slate-900 tracking-tight">
                  {order.order_number}
                </h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusConfig.color}`}
                >
                  {statusConfig.label}
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-0.5">
                Fornecedor: <span className="font-semibold text-slate-700">{order.fornecedor_nome}</span> • Depósito:{' '}
                <span className="font-semibold text-slate-700">{order.deposito_nome}</span>
              </p>
            </div>
          </div>

          {/* Botões de Ação do Ciclo de Vida */}
          <div className="flex flex-wrap items-center gap-2">
            {canApprove && (
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                Aprovar Compra
              </button>
            )}

            {canSend && (
              <button
                onClick={handleSend}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Marcar como Enviado
              </button>
            )}

            {canReceive && (
              <Link
                href={`/recebimento/${order.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
              >
                <PackageCheck className="w-4 h-4" />
                Receber Mercadorias
              </Link>
            )}

            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 font-medium rounded-lg text-sm transition-colors disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Cancelar Pedido
              </button>
            )}
          </div>
        </div>

        {/* Feedback */}
        {message && (
          <div
            className={`p-4 rounded-lg flex items-center justify-between text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {message.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600" />
              )}
              <span>{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-xs uppercase font-bold text-slate-400">
              Fechar
            </button>
          </div>
        )}

        {/* Resumo do Pedido */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase block">Data de Emissão</span>
            <span className="text-sm font-bold text-slate-900 mt-1 block">
              {new Date(order.order_date).toLocaleDateString('pt-BR')}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase block">Previsão de Entrega</span>
            <span className="text-sm font-bold text-slate-900 mt-1 block">
              {order.expected_delivery_date
                ? new Date(order.expected_delivery_date).toLocaleDateString('pt-BR')
                : 'Não informada'}
            </span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase block">Depósito de Entrada</span>
            <span className="text-sm font-bold text-slate-900 mt-1 block">{order.deposito_nome}</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <span className="text-xs font-semibold text-slate-500 uppercase block">Valor Total</span>
            <span className="text-lg font-bold text-blue-700 mt-0.5 block">
              R$ {order.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Tabela de Itens e Status de Recebimento */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-slate-500" />
              Itens da Compra ({items.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4 font-mono">SKU</th>
                  <th className="py-3 px-4 text-center">Solicitado</th>
                  <th className="py-3 px-4 text-center">Já Recebido</th>
                  <th className="py-3 px-4 text-center">Pendente</th>
                  <th className="py-3 px-4 text-right">Custo Unitário</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-medium text-slate-900">{it.produto_nome}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{it.produto_sku}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-800">
                      {it.quantity} {it.produto_unidade}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-600">
                      {it.received_quantity} {it.produto_unidade}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-amber-600">
                      {it.pending_quantity} {it.produto_unidade}
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      R$ {it.unit_cost.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      R$ {it.subtotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Fechamento Financeiro */}
          <div className="p-4 bg-slate-50/50 border-t border-slate-200 flex justify-end">
            <div className="w-72 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal dos Itens:</span>
                <span className="font-medium text-slate-800">R$ {order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Desconto Aplicado:</span>
                  <span>- R$ {order.discount.toFixed(2)}</span>
                </div>
              )}
              {order.freight > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Frete:</span>
                  <span>+ R$ {order.freight.toFixed(2)}</span>
                </div>
              )}
              {order.other_costs > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Outros Custos:</span>
                  <span>+ R$ {order.other_costs.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
                <span>Total da Compra:</span>
                <span className="text-blue-700">R$ {order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recebimentos Efetuados */}
        {receipts.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/60 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-emerald-600" />
                Documentos de Recebimento Físico ({receipts.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                    <th className="py-2.5 px-4">Documento</th>
                    <th className="py-2.5 px-4">Data/Hora</th>
                    <th className="py-2.5 px-4">Nota Fiscal / Ref</th>
                    <th className="py-2.5 px-4 text-center">Itens Recebidos</th>
                    <th className="py-2.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {receipts.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{r.receipt_number}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {new Date(r.received_at).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono">{r.supplier_document || 'Sem NF'}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-700">
                        {r.total_recebido} unidades
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Trilha de Auditoria */}
        {audit.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
              <History className="w-4 h-4 text-slate-500" />
              Histórico de Auditoria
            </h3>
            <div className="space-y-2">
              {audit.map((al) => (
                <div key={al.id} className="text-xs text-slate-600 flex items-start gap-2">
                  <span className="font-mono text-slate-400">
                    {new Date(al.created_at).toLocaleTimeString('pt-BR')} -
                  </span>
                  <span className="font-semibold text-slate-800">{al.user_nome}:</span>
                  <span>{al.detalhes}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function DetalheCompraPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <PurchaseOrderDetailContent />
    </Suspense>
  );
}
