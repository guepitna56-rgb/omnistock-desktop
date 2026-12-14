'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  ArrowDownRight, 
  Search, 
  Filter, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  XCircle, 
  RotateCcw,
  DollarSign,
  X
} from 'lucide-react';

export default function ContasReceberPage() {
  const [receivables, setReceivables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');

  // Modal Receber
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [selectedReceivable, setSelectedReceivable] = useState<any>(null);
  const [receiveAmount, setReceiveAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [interestAmount, setInterestAmount] = useState('0');
  const [fineAmount, setFineAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal Cancelar
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchReceivables = async () => {
    try {
      setLoading(true);
      const url = statusFilter !== 'TODOS' 
        ? `/api/financeiro/receber?status=${statusFilter}` 
        : `/api/financeiro/receber`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReceivables(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReceivables();
  }, [statusFilter]);

  const openReceiveModal = (rec: any) => {
    setSelectedReceivable(rec);
    setReceiveAmount(rec.balance_due.toString());
    setDiscountAmount('0');
    setInterestAmount('0');
    setFineAmount('0');
    setPaymentMethod('PIX');
    setNotes('');
    setReceiveModalOpen(true);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceivable) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/financeiro/receber/${selectedReceivable.id}/receber`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(receiveAmount),
          payment_method: paymentMethod,
          discount_amount: Number(discountAmount) || 0,
          interest_amount: Number(interestAmount) || 0,
          fine_amount: Number(fineAmount) || 0,
          notes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao registrar recebimento');
        return;
      }

      setReceiveModalOpen(false);
      fetchReceivables();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelReceivable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceivable) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/financeiro/receber/${selectedReceivable.id}/cancelar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao cancelar conta');
        return;
      }

      setCancelModalOpen(false);
      fetchReceivables();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const filtered = receivables.filter((r) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      r.document_number.toLowerCase().includes(s) ||
      r.customer_name.toLowerCase().includes(s) ||
      (r.order_number && r.order_number.toLowerCase().includes(s))
    );
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ArrowDownRight className="w-7 h-7 text-emerald-600" />
              Contas a Receber
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Controle de títulos a receber, baixas parciais e totais, juros, multas e liquidações.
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
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por documento, cliente ou número de pedido..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['TODOS', 'ABERTA', 'PARCIAL', 'VENCIDA', 'PAGA', 'CANCELADA'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition shrink-0 ${
                  statusFilter === st
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela de Títulos */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4">Vencimento</th>
                  <th className="py-3 px-4 text-right">Valor Final</th>
                  <th className="py-3 px-4 text-right">Recebido</th>
                  <th className="py-3 px-4 text-right">Saldo Aberto</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Carregando títulos a receber...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Nenhuma conta a receber encontrada.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const isOverdue = r.status === 'VENCIDA';
                    const isPaid = r.status === 'PAGA';
                    const isCancelled = r.status === 'CANCELADA';

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-medium text-slate-900">
                          {r.document_number}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{r.customer_name}</div>
                          <div className="text-xs text-slate-500">{r.customer_document}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">
                          {r.order_number || '---'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                            {new Date(r.due_date + 'T12:00:00Z').toLocaleDateString('pt-BR')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-900">
                          {formatCurrency(r.final_amount)}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600 font-semibold">
                          {formatCurrency(r.received_amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">
                          {formatCurrency(r.balance_due)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isOverdue
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : r.status === 'PARCIAL'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : isCancelled
                                ? 'bg-slate-100 text-slate-500 border border-slate-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {!isPaid && !isCancelled && (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openReceiveModal(r)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer"
                              >
                                Receber
                              </button>
                              {r.received_amount === 0 && (
                                <button
                                  onClick={() => {
                                    setSelectedReceivable(r);
                                    setCancelReason('');
                                    setCancelModalOpen(true);
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition"
                                  title="Cancelar título"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal de Baixa de Pagamento */}
        {receiveModalOpen && selectedReceivable && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  Registrar Recebimento
                </h3>
                <button
                  onClick={() => setReceiveModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmPayment} className="mt-4 space-y-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="text-slate-500">Documento: <span className="text-slate-900 font-mono font-bold">{selectedReceivable.document_number}</span></div>
                  <div className="text-slate-500">Cliente: <span className="text-slate-900 font-bold">{selectedReceivable.customer_name}</span></div>
                  <div className="text-slate-500">Saldo a Receber: <span className="text-emerald-600 font-extrabold text-sm">{formatCurrency(selectedReceivable.balance_due)}</span></div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Valor a Receber (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    max={selectedReceivable.balance_due}
                    value={receiveAmount}
                    onChange={(e) => setReceiveAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-bold shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Forma de Pagamento *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
                  >
                    <option value="PIX">PIX</option>
                    <option value="DINHEIRO">Dinheiro</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="CARTAO">Cartão de Crédito/Débito</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Desconto</label>
                    <input
                      type="number"
                      step="0.01"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Juros</label>
                    <input
                      type="number"
                      step="0.01"
                      value={interestAmount}
                      onChange={(e) => setInterestAmount(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Multa</label>
                    <input
                      type="number"
                      step="0.01"
                      value={fineAmount}
                      onChange={(e) => setFineAmount(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Observações</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Referência, comprovante, etc."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReceiveModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Gravando...' : 'Confirmar Recebimento'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Cancelar Título */}
        {cancelModalOpen && selectedReceivable && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
              <h3 className="text-base font-bold text-slate-900">Cancelar Conta a Receber</h3>
              <p className="text-xs text-slate-500 mt-1">
                Deseja cancelar o título {selectedReceivable.document_number}? Esta ação é irreversível e ficará registrada em auditoria.
              </p>
              <form onSubmit={handleCancelReceivable} className="mt-4 space-y-3">
                <input
                  type="text"
                  placeholder="Motivo do cancelamento *"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(false)}
                    className="px-3 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs"
                  >
                    Confirmar Cancelamento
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
