'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ArrowLeft, 
  ScanBarcode, 
  CheckCircle2, 
  AlertTriangle, 
  Package, 
  Check, 
  RefreshCw,
  Truck,
  ShieldAlert,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { CheckingTaskStatus, CheckingDiscrepancyReason } from '@/lib/db/types';

interface CheckingItem {
  id: string;
  checking_task_id: string;
  product_id: string;
  product_nome: string;
  product_sku: string;
  product_codigo_barras: string;
  expected_quantity: number;
  checked_quantity: number;
  status: 'PENDENTE' | 'PARCIAL' | 'CONFERIDO' | 'CORRETO' | 'DIVERGENCIA';
  checked_at: string | null;
}

interface CheckingTaskDetail {
  id: string;
  sales_order_id: string;
  picking_task_id: string;
  status: CheckingTaskStatus;
  started_at: string | null;
  completed_at: string | null;
  order: {
    id: string;
    order_number: string;
    status: string;
    order_date: string;
    total: number;
  } | null;
  customer: {
    id: string;
    name: string;
    document: string;
  } | null;
  items: CheckingItem[];
  discrepancies: Array<{
    id: string;
    checking_task_item_id?: string;
    product_nome: string;
    product_sku: string;
    expected_quantity: number;
    found_quantity?: number;
    counted_quantity?: number;
    reason: string;
    status: string;
    notes?: string;
    resolver_nome?: string | null;
  }>;
}

function CheckingDetailContent() {
  const params = useParams();
  const router = useRouter();
  const taskId = params.id as string;

  const [task, setTask] = useState<CheckingTaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal de Divergência
  const [modalItem, setModalItem] = useState<CheckingItem | null>(null);
  const [discrepancyFoundQty, setDiscrepancyFoundQty] = useState('');
  const [discrepancyReason, setDiscrepancyReason] = useState<CheckingDiscrepancyReason>('QUANTIDADE_INCORRETA');
  const [discrepancyNotes, setDiscrepancyNotes] = useState('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const fetchTask = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/conferencia/${taskId}`);
      if (res.ok) {
        const data = await res.json();
        setTask(data);
      } else {
        alert('Tarefa de conferência não encontrada');
        router.push('/conferencia');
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

    setBarcodeFeedback(null);

    try {
      const res = await fetch(`/api/conferencia/${task.id}/item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barcode: barcodeInput.trim(),
          increment: true,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setBarcodeFeedback({
          type: 'success',
          message: `Item conferido: +1 un de "${result.product_nome}" (${result.item.checked_quantity}/${result.item.expected_quantity})`,
        });
        setBarcodeInput('');
        fetchTask();
      } else {
        const errData = await res.json();
        setBarcodeFeedback({
          type: 'error',
          message: errData.error || 'Erro na conferência do item',
        });
      }
    } catch {
      setBarcodeFeedback({ type: 'error', message: 'Erro de comunicação ao validar bipagem' });
    }
  };

  const handleManualCheck = async (item: CheckingItem, quantity: number) => {
    if (quantity < 0) return;

    try {
      const res = await fetch(`/api/conferencia/${task!.id}/item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          quantity,
        }),
      });

      if (res.ok) {
        fetchTask();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Erro ao registrar conferência');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    }
  };

  const handleSaveDiscrepancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem || !task) return;

    try {
      const res = await fetch(`/api/conferencia/${task.id}/divergencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: modalItem.id,
          expected_quantity: modalItem.expected_quantity,
          found_quantity: Number(discrepancyFoundQty) || 0,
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

  const handleResolveDiscrepancy = async (discrepancyId: string, action: 'ACEITAR' | 'REJEITAR') => {
    if (!confirm(`Deseja ${action === 'ACEITAR' ? 'aprovar e ajustar' : 'rejeitar'} esta divergência?`)) return;

    try {
      const res = await fetch(`/api/conferencia/${task!.id}/divergencia`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discrepancy_id: discrepancyId,
          action,
        }),
      });

      if (res.ok) {
        fetchTask();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Erro ao resolver divergência');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    }
  };

  const handleCompleteChecking = async () => {
    if (!task) return;

    if (!confirm('Deseja concluir a conferência? A remessa de expedição será gerada automaticamente.')) {
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/conferencia/${task.id}/concluir`, { method: 'POST' });
      if (res.ok) {
        alert('Conferência 100% aprovada! Remessa de expedição pronta.');
        router.push('/expedicao');
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao concluir conferência');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !task) {
    return (
      <AppLayout requiredPermission="CHECKING_VIEW">
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando dados da conferência cega...
        </div>
      </AppLayout>
    );
  }

  const totalExpected = task.items.reduce((s, i) => s + i.expected_quantity, 0);
  const totalChecked = task.items.reduce((s, i) => s + i.checked_quantity, 0);
  const percentDone = totalExpected > 0 ? Math.round((totalChecked / totalExpected) * 100) : 0;
  const isConferido = task.status === 'CONFERIDO';

  return (
    <AppLayout requiredPermission="CHECKING_VIEW">
      <div className="space-y-3.5 pb-5">
        {/* Topbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/conferencia"
              className="p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 transition border border-slate-200 shadow-xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  Conferência do Pedido {task.order?.order_number}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {task.status}
                </span>
              </div>
              <p className="text-slate-500 text-xs mt-0.5">
                Cliente: <strong className="text-slate-800">{task.customer?.name}</strong> • Total do Pedido: <strong className="text-slate-800">R$ {task.order?.total.toFixed(2)}</strong>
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
              onClick={handleCompleteChecking}
              disabled={submitting || isConferido}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold shadow-xs transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isConferido ? 'Conferência Aprovada' : 'Aprovar e Liberar p/ Expedição'}
            </button>
          </div>
        </div>

        {/* Barra de Progresso da Conferência */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-slate-700">Validação Cega de Unidades</span>
            <span className="text-sm font-bold text-slate-900">{totalChecked} de {totalExpected} unidades ({percentDone}%)</span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                percentDone === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${percentDone}%` }}
            />
          </div>
        </div>

        {/* Input Rápido de Bipagem */}
        {!isConferido && (
          <div className="bg-white border border-indigo-200 rounded-xl p-3.5 shadow-xs">
            <form onSubmit={handleBarcodeSubmit} className="space-y-2">
              <label className="text-sm font-semibold text-indigo-700 flex items-center gap-2">
                <ScanBarcode className="w-5 h-5 text-indigo-600" />
                Leitor Óptico / Bipagem Cega de Unidade:
              </label>
              <div className="flex gap-3">
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="Bipe cada produto da caixa para validar no leitor..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="flex-1 bg-slate-50 border-2 border-indigo-400 rounded-lg px-4 py-3 text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white font-mono"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition shadow-xs"
                >
                  Registrar Bip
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

        {/* Divergências Registradas (se houver) */}
        {task.discrepancies.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-rose-800 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              Divergências de Conferência Registradas
            </h3>
            <div className="divide-y divide-rose-200">
              {task.discrepancies.map((disc) => (
                <div key={disc.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">{disc.product_nome}</span> • Motivo: <span className="text-rose-700 font-semibold">{disc.reason}</span>
                    <div className="text-slate-500 mt-0.5">
                      Esperado: {disc.expected_quantity} | Encontrado: {disc.found_quantity || disc.counted_quantity} {disc.notes ? `• ${disc.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      disc.status === 'RESOLVIDO' || disc.status === 'APROVADA' 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {disc.status}
                    </span>
                    {disc.status === 'ABERTO' && (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleResolveDiscrepancy(disc.id, 'ACEITAR')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold shadow-xs"
                        >
                          Aprovar Ajuste
                        </button>
                        <button
                          onClick={() => handleResolveDiscrepancy(disc.id, 'REJEITAR')}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-xs font-semibold shadow-xs"
                        >
                          Rejeitar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lista de Itens a Conferir */}
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Package className="w-4 h-4 text-slate-500" />
            Itens na Caixa de Conferência
          </h2>

          <div className="grid grid-cols-1 gap-3">
            {task.items.map((item) => {
              const isMatch = item.checked_quantity === item.expected_quantity;
              const isOver = item.checked_quantity > item.expected_quantity;

              return (
                <div
                  key={item.id}
                  className={`border rounded-xl p-4 transition shadow-xs ${
                    isMatch
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : isOver
                        ? 'border-rose-300 bg-rose-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{item.product_nome}</span>
                        {isMatch && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                            <Check className="w-3 h-3" /> OK
                          </span>
                        )}
                        {isOver && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Sobra
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-1 flex gap-4">
                        <span>SKU: <strong className="text-slate-700">{item.product_sku}</strong></span>
                        {item.product_codigo_barras && (
                          <span>Cód: <strong className="text-slate-700">{item.product_codigo_barras}</strong></span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 self-end md:self-center">
                      <div className="text-right">
                        <div className="text-xs text-slate-500">Esperado vs Conferido</div>
                        <div className="text-lg font-bold text-slate-900">
                          <span className={item.checked_quantity > 0 ? 'text-indigo-600' : 'text-slate-500'}>
                            {item.checked_quantity}
                          </span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span>{item.expected_quantity} un</span>
                        </div>
                      </div>

                      {!isConferido && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleManualCheck(item, item.expected_quantity)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-semibold border border-slate-200 transition"
                          >
                            Totalizar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalItem(item);
                              setDiscrepancyFoundQty(String(item.checked_quantity));
                              setDiscrepancyReason('QUANTIDADE_INCORRETA');
                              setDiscrepancyNotes('');
                            }}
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

        {/* Modal de Divergência de Conferência */}
        {modalItem && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 max-w-md w-full shadow-xl">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                Divergência na Conferência Física
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Produto: <strong className="text-slate-800">{modalItem.product_nome}</strong> (Esperado: {modalItem.expected_quantity} un)
              </p>

              <form onSubmit={handleSaveDiscrepancy} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Quantidade Física Encontrada na Conferência:
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discrepancyFoundQty}
                    onChange={(e) => setDiscrepancyFoundQty(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-xs"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Motivo da Divergência:
                  </label>
                  <select
                    value={discrepancyReason}
                    onChange={(e) => setDiscrepancyReason(e.target.value as CheckingDiscrepancyReason)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-xs"
                  >
                    <option value="QUANTIDADE_INCORRETA">Quantidade incorreta (falta ou sobra)</option>
                    <option value="PRODUTO_INCORRETO">Produto diferente do pedido</option>
                    <option value="AVARIA">Mercadoria com dano/avaria</option>
                    <option value="FALTA">Falta total do item</option>
                    <option value="SOBRA">Sobra de mercadoria</option>
                    <option value="OUTRO">Outro motivo</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Observações:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Descreva detalhes para o gestor..."
                    value={discrepancyNotes}
                    onChange={(e) => setDiscrepancyNotes(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-xs"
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
                    Salvar Divergência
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

export default function CheckingDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CheckingDetailContent />
    </Suspense>
  );
}
