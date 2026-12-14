'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  PackageCheck, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  Loader2, 
  AlertCircle, 
  FileText, 
  Truck, 
  ShoppingCart,
  Calendar,
  Building2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface PendingPurchaseOrder {
  id: string;
  order_number: string;
  fornecedor_nome: string;
  deposito_nome: string;
  order_date: string;
  status: string;
  itens_count: number;
  total_quantidade_solicitada: number;
  total_quantidade_recebida: number;
}

interface ReceiptDocument {
  id: string;
  receipt_number: string;
  pedido_numero: string;
  fornecedor_nome: string;
  deposito_nome: string;
  received_at: string;
  supplier_document?: string;
  total_quantidade_recebida: number;
  recebido_por_nome: string;
  status: string;
}

export default function RecebimentoPage() {
  const { hasPermission } = useAuth();
  const [activeTab, setActiveTab] = useState<'pendentes' | 'historico'>('pendentes');

  // Pedidos aguardando recebimento
  const [pendingOrders, setPendingOrders] = useState<PendingPurchaseOrder[]>([]);
  const [loadingPending, setLoadingPending] = useState(true);

  // Histórico de recebimentos
  const [receipts, setReceipts] = useState<ReceiptDocument[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fetchPendingOrders = async () => {
    try {
      setLoadingPending(true);
      // Buscar pedidos APROVADOS, PEDIDO_ENVIADO e RECEBIMENTO_PARCIAL
      const res = await fetch('/api/compras?pageSize=50');
      if (res.ok) {
        const data = await res.json();
        const filtered = (data.orders || []).filter(
          (o: any) =>
            o.status === 'APROVADO' ||
            o.status === 'PEDIDO_ENVIADO' ||
            o.status === 'RECEBIMENTO_PARCIAL'
        );
        setPendingOrders(filtered);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPending(false);
    }
  };

  const fetchReceipts = async () => {
    try {
      setLoadingHistory(true);
      const res = await fetch('/api/recebimentos?pageSize=50');
      if (res.ok) {
        const data = await res.json();
        setReceipts(data.receipts || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchPendingOrders();
    fetchReceipts();
  }, []);

  return (
    <AppLayout requiredPermission="RECEIPTS_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <PackageCheck className="w-7 h-7 text-blue-600" />
            Recebimento de Mercadorias
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Conferência física na doca de entrada e incremento automático do estoque
          </p>
        </div>

        {/* Abas */}
        <div className="border-b border-slate-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('pendentes')}
              className={`py-3 px-1 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'pendentes'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <span>Aguardando Recebimento</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800 font-bold">
                {pendingOrders.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('historico')}
              className={`py-3 px-1 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'historico'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <span>Documentos Recebidos</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600 font-semibold">
                {receipts.length}
              </span>
            </button>
          </nav>
        </div>

        {/* Aba 1: Compras Aguardando Recebimento */}
        {activeTab === 'pendentes' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Pedidos Autorizados para Conferência de Entrada
              </h2>
            </div>

            {loadingPending ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                <p className="text-sm">Buscando pedidos aptos para recebimento...</p>
              </div>
            ) : pendingOrders.length === 0 ? (
              <div className="p-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
                <h3 className="text-base font-semibold text-slate-800">Doca Livre</h3>
                <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
                  Não há pedidos aprovados aguardando recebimento no momento.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Pedido</th>
                      <th className="py-3 px-4">Fornecedor</th>
                      <th className="py-3 px-4">Depósito Destino</th>
                      <th className="py-3 px-4">Data do Pedido</th>
                      <th className="py-3 px-4 text-center">Progresso de Entrega</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {pendingOrders.map((po) => {
                      const perc = po.total_quantidade_solicitada > 0
                        ? Math.round((po.total_quantidade_recebida / po.total_quantidade_solicitada) * 100)
                        : 0;

                      return (
                        <tr key={po.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {po.order_number}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {po.fornecedor_nome}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {po.deposito_nome}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500">
                            {new Date(po.order_date).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="text-xs font-semibold text-slate-800">
                              {po.total_quantidade_recebida} / {po.total_quantidade_solicitada} un ({perc}%)
                            </div>
                            <div className="w-24 bg-slate-200 h-1.5 rounded-full mx-auto mt-1 overflow-hidden">
                              <div
                                className="bg-blue-600 h-full rounded-full"
                                style={{ width: `${Math.min(100, perc)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${
                                po.status === 'RECEBIMENTO_PARCIAL'
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {po.status === 'RECEBIMENTO_PARCIAL' ? 'Recebimento Parcial' : 'Pronto p/ Receber'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {hasPermission('RECEIPTS_FINALIZE') && (
                              <Link
                                href={`/recebimento/${po.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
                              >
                                Conferir & Receber
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Aba 2: Histórico de Documentos de Recebimento */}
        {activeTab === 'historico' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Histórico de Entradas Concluídas
              </h2>
            </div>

            {loadingHistory ? (
              <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
                <p className="text-sm">Carregando documentos...</p>
              </div>
            ) : receipts.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-sm">
                Nenhum documento de recebimento registrado ainda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Doc. Recebimento</th>
                      <th className="py-3 px-4">Pedido Origem</th>
                      <th className="py-3 px-4">Fornecedor</th>
                      <th className="py-3 px-4">Depósito</th>
                      <th className="py-3 px-4">Data / Hora</th>
                      <th className="py-3 px-4">NF Fornecedor</th>
                      <th className="py-3 px-4 text-center">Qtd Recebida</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {receipts.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {r.receipt_number}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-blue-600 font-semibold">
                          {r.pedido_numero}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {r.fornecedor_nome}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {r.deposito_nome}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {new Date(r.received_at).toLocaleString('pt-BR')}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {r.supplier_document || 'S/N'}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-emerald-700">
                          {r.total_quantidade_recebida} un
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
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
