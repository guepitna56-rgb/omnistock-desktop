'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ArrowLeft, 
  ScanBarcode, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  Package, 
  Check, 
  Flame, 
  Clock, 
  Save, 
  RefreshCw,
  ExternalLink,
  Info
} from 'lucide-react';
import { OrderPriority, PickingTaskStatus, PickingDiscrepancyReason } from '@/lib/db/types';

interface PickingItem {
  id: string;
  picking_task_id: string;
  sales_order_item_id: string;
  product_id: string;
  product_nome: string;
  product_sku: string;
  product_codigo_barras: string;
  warehouse_location_id: string;
  location_codigo: string;
  location_descricao: string;
  requested_quantity: number;
  picked_quantity: number;
  status: 'PENDENTE' | 'PARCIAL' | 'SEPARADO' | 'DIVERGENCIA';
  picked_at: string | null;
}

interface PickingTaskDetail {
  id: string;
  sales_order_id: string;
  priority: OrderPriority;
  status: PickingTaskStatus;
  started_at: string | null;
  completed_at: string | null;
  order: {
    id: string;
    order_number: string;
    status: string;
    order_date: string;
    total: number;
    warehouse_nome: string;
  } | null;
  customer: {
    id: string;
    name: string;
    document: string;
    phone?: string;
  } | null;
  items: PickingItem[];
  discrepancies: Array<{
    id: string;
    product_nome: string;
    product_sku: string;
    expected_quantity: number;
    reported_quantity: number;
    reason: string;
    notes?: string;
  }>;
}

function PickingDetailContent() {
  const params = useParams();
  const router = useRouter();
  const taskId = params.id as string;

  const [task, setTask] = useState<PickingTaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal de Divergência
  const [modalItem, setModalItem] = useState<PickingItem | null>(null);
  const [discrepancyQty, setDiscrepancyQty] = useState('');
  const [discrepancyReason, setDiscrepancyReason] = useState<PickingDiscrepancyReason>('ESTOQUE_INCORRETO');
  const [discrepancyNotes, setDiscrepancyNotes] = useState('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const fetchTask = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/separacao/${taskId}`);
      if (res.ok) {
        const data = await res.json();
        setTask(data);
      } else {
        alert('Tarefa de separação não encontrada');
        router.push('/separacao');
      }
    } catch (err) {
      console.error('Erro ao buscar tarefa:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  useEffect(() => {
    if (!loading && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [loading]);

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim() || !task) return;

    const scanned = barcodeInput.trim().toLowerCase();
    setBarcodeFeedback(null);

    // Localizar item compatível
    const matchedItem = task.items.find((item) => {
      const matchSku = item.product_sku.toLowerCase() === scanned;
      const matchBar = item.product_codigo_barras && item.product_codigo_barras.toLowerCase() === scanned;
      return matchSku || matchBar;
    });

    if (!matchedItem) {
      setBarcodeFeedback({
        type: 'error',
        message: `Código inválido (${barcodeInput})! Nenhum item pendente com este SKU ou código de barras.`,
      });
      setBarcodeInput('');
      return;
    }

    if (matchedItem.picked_quantity >= matchedItem.requested_quantity) {
      setBarcodeFeedback({
        type: 'error',
        message: `O produto "${matchedItem.product_nome}" já foi totalmente separado (${matchedItem.requested_quantity} un).`,
      });
      setBarcodeInput('');
      return;
    }

    // Registrar incremento
    const newQty = matchedItem.picked_quantity + 1;
    try {
      const res = await fetch(`/api/separacao/${task.id}/item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: matchedItem.id,
          barcode_scanned: barcodeInput.trim(),
          picked_quantity: newQty,
        }),
      });

      if (res.ok) {
        setBarcodeFeedback({
          type: 'success',
          message: `Item bipado com sucesso: +1 un de "${matchedItem.product_nome}" (${newQty}/${matchedItem.requested_quantity})`,
        });
        setBarcodeInput('');
        fetchTask();
      } else {
        const errData = await res.json();
        setBarcodeFeedback({
          type: 'error',
          message: errData.error || 'Erro ao registrar bipagem',
        });
      }
    } catch {
      setBarcodeFeedback({ type: 'error', message: 'Erro de comunicação ao validar bipagem' });
    }
  };

  const handleManualQuantity = async (item: PickingItem, quantity: number) => {
    if (quantity < 0 || quantity > item.requested_quantity) return;

    try {
      const res = await fetch(`/api/separacao/${task!.id}/item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          picked_quantity: quantity,
        }),
      });

      if (res.ok) {
        fetchTask();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Erro ao registrar quantidade');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    }
  };

  const handleOpenDiscrepancyModal = (item: PickingItem) => {
    setModalItem(item);
    setDiscrepancyQty(String(item.picked_quantity));
    setDiscrepancyReason('ESTOQUE_INCORRETO');
    setDiscrepancyNotes('');
  };

  const handleSaveDiscrepancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem || !task) return;

    try {
      const res = await fetch(`/api/separacao/${task.id}/divergencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: modalItem.id,
          reported_quantity: Number(discrepancyQty) || 0,
          reason: discrepancyReason,
          notes: discrepancyNotes,
        }),
      });

      if (res.ok) {
        setModalItem(null);
        fetchTask();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Erro ao registrar divergência');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    }
  };

  const handleCompletePicking = async () => {
    if (!task) return;

    const incomplete = task.items.filter((i) => i.status === 'PENDENTE');
    if (incomplete.length > 0) {
      alert(`Ainda restam ${incomplete.length} itens não iniciados. Separe-os ou aponte uma divergência.`);
      return;
    }

    if (!confirm('Deseja concluir a separação e encaminhar este pedido para a conferência?')) {
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/separacao/${task.id}/concluir`, { method: 'POST' });
      if (res.ok) {
        alert('Separação concluída com sucesso! Tarefa de conferência gerada.');
        router.push('/conferencia');
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao concluir separação');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !task) {
    return (
      <AppLayout requiredPermission="PICKING_VIEW">
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando dados da rota de separação...
        </div>
      </AppLayout>
    );
  }

  const totalRequested = task.items.reduce((s, i) => s + i.requested_quantity, 0);
  const totalPicked = task.items.reduce((s, i) => s + i.picked_quantity, 0);
  const percentDone = totalRequested > 0 ? Math.round((totalPicked / totalRequested) * 100) : 0;
  const allPicked = task.items.every((i) => i.status === 'SEPARADO' || i.status === 'DIVERGENCIA');

  return (
    <AppLayout requiredPermission="PICKING_VIEW">
      <div className="space-y-3.5 pb-5">
        {/* Topbar com Navegação e Ações */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/separacao"
              className="p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 transition border border-slate-200 shadow-xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  Separação do Pedido {task.order?.order_number}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  {task.status}
                </span>
                {task.priority === 'URGENTE' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                    <Flame className="w-3 h-3" /> URGENTE
                  </span>
                )}
              </div>
              <p className="text-slate-500 text-xs mt-0.5">
                Cliente: <span className="text-slate-800 font-semibold">{task.customer?.name}</span> • Depósito: <span className="text-slate-800 font-medium">{task.order?.warehouse_nome}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchTask}
              className="p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 transition border border-slate-200 shadow-xs"
              title="Recarregar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleCompletePicking}
              disabled={submitting || task.status === 'SEPARADO'}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold shadow-xs transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {task.status === 'SEPARADO' ? 'Separação Concluída' : 'Finalizar Separação'}
            </button>
          </div>
        </div>

        {/* Barra de Progresso Geral */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-slate-700">Progresso Geral de Coleta</span>
            <span className="text-sm font-bold text-slate-900">{totalPicked} de {totalRequested} unidades ({percentDone}%)</span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                percentDone === 100 ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
              style={{ width: `${percentDone}%` }}
            />
          </div>
        </div>

        {/* Input Rápido do Leitor de Código de Barras */}
        {task.status !== 'SEPARADO' && (
          <div className="bg-white border border-blue-200 rounded-xl p-3.5 shadow-xs">
            <form onSubmit={handleBarcodeSubmit} className="space-y-2">
              <label className="text-sm font-semibold text-blue-700 flex items-center gap-2">
                <ScanBarcode className="w-5 h-5 text-blue-600" />
                Leitor Óptico / Bipagem Rápida de Produto:
              </label>
              <div className="flex gap-3">
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="Bipe o código de barras ou digite o SKU e pressione Enter..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="flex-1 bg-slate-50 border-2 border-blue-400 rounded-lg px-4 py-3 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white font-mono"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold transition shadow-xs"
                >
                  Confirmar Bip
                </button>
              </div>
            </form>

            {barcodeFeedback && (
              <div
                className={`mt-3 p-3 rounded-lg text-sm flex items-center gap-2 border ${
                  barcodeFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {barcodeFeedback.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{barcodeFeedback.message}</span>
              </div>
            )}
          </div>
        )}

        {/* Lista de Itens a Coletar no Armazém */}
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-slate-500" />
            Itens da Ordem de Coleta (Ordenados por Localização Física)
          </h2>

          <div className="grid grid-cols-1 gap-3">
            {task.items.map((item, index) => {
              const isComplete = item.picked_quantity === item.requested_quantity;
              const hasDiff = item.status === 'DIVERGENCIA';

              return (
                <div
                  key={item.id}
                  className={`border rounded-xl p-4 transition shadow-xs ${
                    isComplete
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : hasDiff
                        ? 'border-rose-300 bg-rose-50/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Localização em Destaque */}
                    <div className="flex items-start gap-3">
                      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex flex-col items-center justify-center min-w-24">
                        <MapPin className="w-4 h-4 mb-0.5" />
                        <span className="text-xs font-mono font-bold">{item.location_codigo}</span>
                        <span className="text-[10px] text-slate-500">{item.location_descricao || 'Local'}</span>
                      </div>

                      {/* Informações do Produto */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">{item.product_nome}</span>
                          {isComplete && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Coletado
                            </span>
                          )}
                          {hasDiff && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Divergência
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-1 flex flex-wrap gap-x-4 gap-y-1">
                          <span>SKU: <strong className="text-slate-700">{item.product_sku}</strong></span>
                          {item.product_codigo_barras && (
                            <span>EAN/Cód: <strong className="text-slate-700">{item.product_codigo_barras}</strong></span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantidades e Ações */}
                    <div className="flex items-center justify-between md:justify-end gap-4 self-end md:self-center">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Solicitado vs Separado</div>
                        <div className="text-lg font-bold text-slate-900">
                          <span className={item.picked_quantity > 0 ? 'text-blue-600' : 'text-slate-500'}>
                            {item.picked_quantity}
                          </span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span>{item.requested_quantity} un</span>
                        </div>
                      </div>

                      {task.status !== 'SEPARADO' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleManualQuantity(item, item.requested_quantity)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-semibold border border-slate-200 transition"
                            title="Completar todo este item"
                          >
                            Totalizar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDiscrepancyModal(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs text-rose-700 border border-rose-200 font-semibold transition"
                          >
                            Divergência
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal de Divergência de Separação */}
        {modalItem && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 max-w-md w-full shadow-xl">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Registrar Divergência de Separação
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Produto: <strong className="text-slate-800">{modalItem.product_nome}</strong> (Solicitado: {modalItem.requested_quantity} un)
              </p>

              <form onSubmit={handleSaveDiscrepancy} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Quantidade Efetivamente Encontrada:
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={modalItem.requested_quantity}
                    value={discrepancyQty}
                    onChange={(e) => setDiscrepancyQty(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Motivo da Divergência:
                  </label>
                  <select
                    value={discrepancyReason}
                    onChange={(e) => setDiscrepancyReason(e.target.value as PickingDiscrepancyReason)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  >
                    <option value="ESTOQUE_INCORRETO">Estoque físico menor que o registrado</option>
                    <option value="PRODUTO_NAO_LOCALIZADO">Produto não localizado na posição</option>
                    <option value="AVARIA">Produto avariado / impróprio para venda</option>
                    <option value="DIFERENCA_FISICA">Diferença de lote ou embalagem</option>
                    <option value="OUTRO">Outro motivo operacional</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Observações do Operador:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Descreva detalhes para o gestor de armazém..."
                    value={discrepancyNotes}
                    onChange={(e) => setDiscrepancyNotes(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalItem(null)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-sm font-medium shadow-xs transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-sm font-semibold shadow-xs transition"
                  >
                    Registrar Divergência
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function PickingDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <PickingDetailContent />
    </Suspense>
  );
}
