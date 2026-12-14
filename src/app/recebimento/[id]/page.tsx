'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  PackageCheck, 
  ChevronLeft, 
  CheckCircle2, 
  AlertCircle, 
  Building2, 
  Warehouse, 
  FileText, 
  Save, 
  Loader2, 
  ArrowRight,
  MapPin,
  Clock
} from 'lucide-react';

interface ReceiptCheckItem {
  purchase_order_item_id: string;
  product_id: string;
  produto_nome: string;
  produto_sku: string;
  produto_unidade: string;
  quantity_ordered: number;
  quantity_already_received: number;
  pending_quantity: number;
  quantity_receiving: number;
  location_id?: string;
  unit_cost: number;
}

interface LocationOption {
  id: string;
  codigo: string;
  nome: string;
  tipo: string;
}

function RecebimentoConferenciaContent() {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const router = useRouter();
  const { hasPermission } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<any | null>(null);
  const [items, setItems] = useState<ReceiptCheckItem[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Dados do Documento Fiscal / Fornecedor
  const [supplierDocument, setSupplierDocument] = useState('');
  const [supplierDocumentDate, setSupplierDocumentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');

  // Chave única de idempotência por sessão de conferência
  const [idempotencyKey] = useState(
    () => `idemp-rec-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
  );

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const resOrder = await fetch(`/api/compras/${id}`);
        if (!resOrder.ok) throw new Error('Falha ao carregar pedido de compra');
        const orderData = await resOrder.json();
        setOrder(orderData.order);

        // Mapear itens da compra
        const mappedItems: ReceiptCheckItem[] = (orderData.items || []).map((it: any) => ({
          purchase_order_item_id: it.id,
          product_id: it.product_id,
          produto_nome: it.produto_nome,
          produto_sku: it.produto_sku,
          produto_unidade: it.produto_unidade,
          quantity_ordered: it.quantity,
          quantity_already_received: it.received_quantity,
          pending_quantity: it.pending_quantity,
          quantity_receiving: it.pending_quantity, // Sugestão inicial: receber todo o saldo pendente
          unit_cost: it.unit_cost,
        }));
        setItems(mappedItems);

        // Carregar localizações do armazém da compra
        if (orderData.order?.warehouse_id) {
          const resLoc = await fetch(`/api/depositos/${orderData.order.warehouse_id}/localizacoes`);
          if (resLoc.ok) {
            const locData = await resLoc.json();
            const activeLocs = (locData.locations || []).filter((l: any) => l.status === 'ATIVO');
            setLocations(activeLocs);

            // Pré-selecionar localização padrão (doca de recebimento ou a primeira de armazenagem)
            const defaultLoc = activeLocs.find((l: any) => l.tipo === 'recebimento') || activeLocs[0];
            if (defaultLoc) {
              setItems((prev) =>
                prev.map((it) => ({ ...it, location_id: defaultLoc.id }))
              );
            }
          }
        }
      } catch (err: any) {
        setError(err.message || 'Erro ao carregar conferência de recebimento');
      } finally {
        setLoading(false);
      }
    }

    if (id) loadData();
  }, [id]);

  const handleUpdateQuantityReceiving = (index: number, val: string) => {
    const num = Number(val);
    const updated = [...items];
    updated[index].quantity_receiving = isNaN(num) ? 0 : Math.max(0, num);
    setItems(updated);
  };

  const handleUpdateLocation = (index: number, locId: string) => {
    const updated = [...items];
    updated[index].location_id = locId;
    setItems(updated);
  };

  const handleReceiveAll = () => {
    setItems((prev) =>
      prev.map((it) => ({ ...it, quantity_receiving: it.pending_quantity }))
    );
  };

  const handleClearAll = () => {
    setItems((prev) =>
      prev.map((it) => ({ ...it, quantity_receiving: 0 }))
    );
  };

  const handleSubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const itemsToReceive = items.filter((it) => it.quantity_receiving > 0);
    if (itemsToReceive.length === 0) {
      setError('Informe a quantidade recebida de pelo menos um produto para confirmar.');
      return;
    }

    // Validar se algum item excede a quantidade pendente
    const exceedingItem = itemsToReceive.find((it) => it.quantity_receiving > it.pending_quantity);
    if (exceedingItem) {
      setError(
        `O item "${exceedingItem.produto_nome}" não pode receber mais do que a quantidade pendente (${exceedingItem.pending_quantity} un).`
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/recebimentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          purchase_order_id: id,
          warehouse_id: order.warehouse_id,
          supplier_document: supplierDocument,
          supplier_document_date: supplierDocumentDate,
          notes,
          idempotency_key: idempotencyKey,
          items: itemsToReceive.map((it) => ({
            purchase_order_item_id: it.purchase_order_item_id,
            product_id: it.product_id,
            quantity_received: it.quantity_receiving,
            unit_cost: it.unit_cost,
            location_id: it.location_id,
          })),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao processar recebimento');
      }

      const receiptResult = await res.json();
      setSuccess(
        `Recebimento ${receiptResult.receipt.receipt_number} confirmado com sucesso! O estoque foi incrementado.`
      );

      setTimeout(() => {
        router.push(`/compras/${id}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="RECEIPTS_FINALIZE">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
          <p className="text-sm text-slate-500">Preparando tela de conferência física...</p>
        </div>
      </AppLayout>
    );
  }

  if (!order) {
    return (
      <AppLayout requiredPermission="RECEIPTS_FINALIZE">
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h2 className="text-lg font-semibold text-slate-800">Pedido não encontrado</h2>
          <Link href="/recebimento" className="mt-4 inline-flex items-center gap-2 text-blue-600 text-sm font-medium">
            <ChevronLeft className="w-4 h-4" /> Voltar para recebimento
          </Link>
        </div>
      </AppLayout>
    );
  }

  const totalRecebendoAgora = items.reduce((acc, it) => acc + (it.quantity_receiving || 0), 0);

  return (
    <AppLayout requiredPermission="RECEIPTS_FINALIZE">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href={`/compras/${id}`}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <PackageCheck className="w-7 h-7 text-emerald-600" />
                  Conferência de Recebimento
                </h1>
                <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-800 rounded">
                  {order.order_number}
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-0.5">
                Fornecedor: <span className="font-semibold text-slate-700">{order.fornecedor_nome}</span> • Depósito Destino:{' '}
                <span className="font-semibold text-slate-700">{order.deposito_nome}</span>
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-3 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmitReceipt} className="space-y-6">
          {/* Dados Fiscais e Comprovante do Fornecedor */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileText className="w-4 h-4 text-slate-500" />
              Documento do Fornecedor & Identificação
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Número da Nota Fiscal / Documento
                </label>
                <input
                  type="text"
                  placeholder="Ex: NF-e 12345"
                  value={supplierDocument}
                  onChange={(e) => setSupplierDocument(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Data de Emissão do Documento
                </label>
                <input
                  type="date"
                  value={supplierDocumentDate}
                  onChange={(e) => setSupplierDocumentDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Observações da Doca / Lote
                </label>
                <input
                  type="text"
                  placeholder="Ex: Mercadoria intacta, palete 03..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Grade de Conferência */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Grade de Conferência Física dos Produtos
                </h2>
                <p className="text-xs text-slate-500">
                  Valide a quantidade física recebida na doca. A entrada é atômica e atualiza o saldo oficial.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReceiveAll}
                  className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-md transition-colors"
                >
                  Receber Todo o Saldo Pendente
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
                >
                  Zerar Contagens
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-4 text-center">Pedido</th>
                    <th className="py-3 px-4 text-center">Já Recebido</th>
                    <th className="py-3 px-4 text-center">Pendente</th>
                    <th className="py-3 px-4 text-center w-36">Recebendo Agora *</th>
                    <th className="py-3 px-4 w-48">Localização no Armazém</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {items.map((item, idx) => {
                    const isExceeding = item.quantity_receiving > item.pending_quantity;
                    const isFull = item.quantity_receiving === item.pending_quantity && item.pending_quantity > 0;
                    const isPartial = item.quantity_receiving > 0 && item.quantity_receiving < item.pending_quantity;

                    return (
                      <tr
                        key={item.purchase_order_item_id}
                        className={`transition-colors ${
                          isExceeding
                            ? 'bg-rose-50/50'
                            : isFull
                            ? 'bg-emerald-50/30'
                            : 'hover:bg-slate-50/40'
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{item.produto_nome}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            SKU: {item.produto_sku} • {item.produto_unidade}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                          {item.quantity_ordered}
                        </td>

                        <td className="py-3.5 px-4 text-center font-semibold text-slate-500">
                          {item.quantity_already_received}
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-amber-600">
                          {item.pending_quantity}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <input
                            type="number"
                            min="0"
                            max={item.pending_quantity}
                            value={item.quantity_receiving}
                            onChange={(e) => handleUpdateQuantityReceiving(idx, e.target.value)}
                            className={`w-28 text-center px-2 py-1.5 border rounded-lg text-sm font-bold focus:outline-none focus:ring-2 ${
                              isExceeding
                                ? 'border-rose-400 bg-rose-50 text-rose-700 focus:ring-rose-500'
                                : isFull
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-800 focus:ring-emerald-500'
                                : 'border-slate-300 focus:ring-blue-500 text-slate-900'
                            }`}
                          />
                          {isExceeding && (
                            <div className="text-[10px] text-rose-600 font-semibold mt-0.5">
                              Excede pendente!
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <select
                            value={item.location_id || ''}
                            onChange={(e) => handleUpdateLocation(idx, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                          >
                            {locations.map((loc) => (
                              <option key={loc.id} value={loc.id}>
                                {loc.codigo} - {loc.nome} ({loc.tipo})
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Rodapé da Conferência */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                Total de itens a dar entrada agora:{' '}
                <strong className="text-slate-900 font-bold text-base">{totalRecebendoAgora}</strong> unidades
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href={`/compras/${id}`}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-white"
                >
                  Cancelar
                </Link>

                <button
                  type="submit"
                  disabled={submitting || totalRecebendoAgora <= 0}
                  className="inline-flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <Save className="w-4 h-4" />
                  Finalizar Recebimento e Atualizar Estoque
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

export default function RecebimentoDetalhePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <RecebimentoConferenciaContent />
    </Suspense>
  );
}
