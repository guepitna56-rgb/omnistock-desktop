'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  ArrowUpRight, 
  Search, 
  Download, 
  XCircle, 
  DollarSign,
  X
} from 'lucide-react';

export default function ContasPagarPage() {
  const [payables, setPayables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');

  // Modal Pagar
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPayable, setSelectedPayable] = useState<any>(null);
  const [payAmount, setPayAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [interestAmount, setInterestAmount] = useState('0');
  const [fineAmount, setFineAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal Cancelar
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchPayables = async () => {
    try {
      setLoading(true);
      const url = statusFilter !== 'TODOS' 
        ? `/api/financeiro/pagar?status=${statusFilter}` 
        : `/api/financeiro/pagar`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setPayables(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayables();
  }, [statusFilter]);

  const openPayModal = (p: any) => {
    setSelectedPayable(p);
    setPayAmount(p.balance_due.toString());
    setDiscountAmount('0');
    setInterestAmount('0');
    setFineAmount('0');
    setPaymentMethod('PIX');
    setNotes('');
    setPayModalOpen(true);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayable) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/financeiro/pagar/${selectedPayable.id}/pagar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(payAmount),
          payment_method: paymentMethod,
          discount_amount: Number(discountAmount) || 0,
          interest_amount: Number(interestAmount) || 0,
          fine_amount: Number(fineAmount) || 0,
          notes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao registrar pagamento');
        return;
      }

      setPayModalOpen(false);
      fetchPayables();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPayable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayable) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/financeiro/pagar/${selectedPayable.id}/cancelar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao cancelar conta a pagar');
        return;
      }

      setCancelModalOpen(false);
      fetchPayables();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const filtered = payables.filter((p) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      p.document_number.toLowerCase().includes(s) ||
      p.supplier_name.toLowerCase().includes(s) ||
      (p.order_number && p.order_number.toLowerCase().includes(s))
    );
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ArrowUpRight className="w-7 h-7 text-rose-600" />
              Contas a Pagar
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Compromissos financeiros originados de compras de mercadorias e operações da distribuidora.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/api/financeiro/exportar?type=pagar"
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
              placeholder="Buscar por documento, fornecedor ou pedido de compra..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['TODOS', 'ABERTA', 'PARCIAL', 'VENCIDA', 'PAGA', 'CANCELADA'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition shrink-0 ${
                  statusFilter === st
                    ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela de Títulos a Pagar */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4">Favorecido / Fornecedor</th>
                  <th className="py-3 px-4">Compra / Origem</th>
                  <th className="py-3 px-4">Vencimento</th>
                  <th className="py-3 px-4 text-right">Valor Final</th>
                  <th className="py-3 px-4 text-right">Valor Pago</th>
                  <th className="py-3 px-4 text-right">Saldo Aberto</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Carregando compromissos a pagar...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Nenhuma conta a pagar encontrada.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const isOverdue = p.status === 'VENCIDA';
                    const isPaid = p.status === 'PAGA';
                    const isCancelled = p.status === 'CANCELADA';

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-medium text-slate-900">
                          {p.document_number}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{p.supplier_name}</div>
                          <div className="text-xs text-slate-500">{p.description}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">
                          {p.order_number || '---'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-700'}`}>
                            {new Date(p.due_date + 'T12:00:00Z').toLocaleDateString('pt-BR')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-900">
                          {formatCurrency(p.final_amount)}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600 font-semibold">
                          {formatCurrency(p.paid_amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">
                          {formatCurrency(p.balance_due)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isOverdue
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : p.status === 'PARCIAL'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : isCancelled
                                ? 'bg-slate-100 text-slate-500 border border-slate-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {!isPaid && !isCancelled && (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openPayModal(p)}
                                className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition shadow-xs"
                              >
                                Pagar
                              </button>
                              {p.paid_amount === 0 && (
                                <button
                                  onClick={() => {
                                    setSelectedPayable(p);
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

        {/* Modal de Pagamento */}
        {payModalOpen && selectedPayable && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-rose-600" />
                  Efetuar Pagamento
                </h3>
                <button
                  onClick={() => setPayModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmPayment} className="mt-4 space-y-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="text-slate-500">Documento: <span className="text-slate-900 font-mono font-bold">{selectedPayable.document_number}</span></div>
                  <div className="text-slate-500">Favorecido: <span className="text-slate-900 font-bold">{selectedPayable.supplier_name}</span></div>
                  <div className="text-slate-500">Saldo a Pagar: <span className="text-rose-600 font-extrabold text-sm">{formatCurrency(selectedPayable.balance_due)}</span></div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Valor do Pagamento (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    max={selectedPayable.balance_due}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 font-bold shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Forma de Pagamento *
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 shadow-xs"
                  >
                    <option value="PIX">PIX</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="DINHEIRO">Dinheiro</option>
                    <option value="CARTAO">Cartão Corporativo</option>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Observações / Comprovante</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Número de autenticação bancária, etc."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Gravando...' : 'Confirmar Pagamento'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Cancelar Título */}
        {cancelModalOpen && selectedPayable && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
              <h3 className="text-base font-bold text-slate-900">Cancelar Conta a Pagar</h3>
              <p className="text-xs text-slate-500 mt-1">
                Deseja cancelar o título {selectedPayable.document_number}? Esta ação ficará registrada em auditoria.
              </p>
              <form onSubmit={handleCancelPayable} className="mt-4 space-y-3">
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
