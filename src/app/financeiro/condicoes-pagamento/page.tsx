'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  CreditCard, 
  PlusCircle, 
  CheckCircle, 
  XCircle, 
  X,
  Calendar
} from 'lucide-react';

export default function CondicoesPagamentoPage() {
  const [terms, setTerms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('PARCELADO');
  const [installments, setInstallments] = useState('1');
  const [intervalDays, setIntervalDays] = useState('30');
  const [firstDueDays, setFirstDueDays] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const fetchTerms = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/financeiro/condicoes-pagamento');
      if (res.ok) setTerms(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTerms();
  }, []);

  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('/api/financeiro/condicoes-pagamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          type,
          installments: Number(installments),
          interval_days: Number(intervalDays),
          first_due_days: Number(firstDueDays),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao criar condição');
        return;
      }

      setModalOpen(false);
      setName('');
      setDescription('');
      fetchTerms();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (term: any) => {
    try {
      const res = await fetch(`/api/financeiro/condicoes-pagamento/${term.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !term.active }),
      });
      if (res.ok) fetchTerms();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="w-7 h-7 text-emerald-600" />
              Condições de Pagamento & Prazos
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Políticas comerciais padronizadas para vendas e compras com geração automática de parcelas.
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Nova Condição
          </button>
        </div>

        {/* Tabela */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nome da Condição</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4 text-center">Parcelas</th>
                  <th className="py-3 px-4 text-center">Intervalo (dias)</th>
                  <th className="py-3 px-4 text-center">Carência 1ª (dias)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Carregando condições...</td>
                  </tr>
                ) : terms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Nenhuma condição cadastrada.</td>
                  </tr>
                ) : (
                  terms.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        {t.description && <div className="text-xs text-slate-500">{t.description}</div>}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700 font-medium">{t.type}</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-900">{t.installments}x</td>
                      <td className="py-3 px-4 text-center text-slate-600">{t.interval_days} dias</td>
                      <td className="py-3 px-4 text-center text-slate-600">{t.first_due_days} dias</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${t.active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                          {t.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleActive(t)}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                        >
                          {t.active ? 'Desativar' : 'Ativar'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Nova Condição */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  Nova Condição de Pagamento
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTerm} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Condição *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 30 / 60 Dias, À Vista, 3x Sem Juros"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo *</label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                    >
                      <option value="A_VISTA">À Vista</option>
                      <option value="PRAZO">A Prazo</option>
                      <option value="PARCELADO">Parcelado</option>
                      <option value="PERSONALIZADO">Personalizado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Qtd. Parcelas *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={installments}
                      onChange={(e) => setInstallments(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 font-bold shadow-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Carência 1ª Parcela (dias)</label>
                    <input
                      type="number"
                      min="0"
                      value={firstDueDays}
                      onChange={(e) => setFirstDueDays(e.target.value)}
                      placeholder="0 = Hoje"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Intervalo entre Parcelas (dias)</label>
                    <input
                      type="number"
                      min="1"
                      value={intervalDays}
                      onChange={(e) => setIntervalDays(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Comercial</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Instruções comerciais ou notas"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    {submitting ? 'Salvando...' : 'Salvar Condição'}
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
