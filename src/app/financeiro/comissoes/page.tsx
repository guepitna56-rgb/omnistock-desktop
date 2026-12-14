'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { 
  Percent, 
  Search, 
  PlusCircle, 
  CheckCircle, 
  DollarSign, 
  UserCheck, 
  X,
  Settings
} from 'lucide-react';

export default function ComissoesPage() {
  const [commissions, setCommissions] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');

  // Modal Nova Regra
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState('');
  const [percentage, setPercentage] = useState('3');
  const [basis, setBasis] = useState('PEDIDO');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [commRes, rulesRes, usersRes] = await Promise.all([
        fetch(statusFilter !== 'TODOS' ? `/api/financeiro/comissoes?status=${statusFilter}` : `/api/financeiro/comissoes`),
        fetch('/api/financeiro/comissoes/regras'),
        fetch('/api/usuarios'),
      ]);

      if (commRes.ok) setCommissions(await commRes.json());
      if (rulesRes.ok) setRules(await rulesRes.json());
      if (usersRes.ok) {
        const users = await usersRes.json();
        setSellers(users.filter((u: any) => u.perfil === 'VENDEDOR' || u.perfil === 'ADMIN' || u.perfil === 'GESTOR'));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('/api/financeiro/comissoes/regras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: selectedSeller,
          percentage: Number(percentage),
          calculation_basis: basis,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Erro ao criar regra de comissão');
        return;
      }

      setRuleModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayCommission = async (id: string) => {
    if (!confirm('Deseja confirmar a quitação desta comissão para o vendedor?')) return;
    try {
      const res = await fetch(`/api/financeiro/comissoes/${id}/pagar`, {
        method: 'POST',
      });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao pagar comissão');
      }
    } catch (err: any) {
      alert(err?.message || 'Erro inesperado');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const filtered = commissions.filter((c) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return c.seller_name.toLowerCase().includes(s) || (c.order_number && c.order_number.toLowerCase().includes(s));
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Percent className="w-7 h-7 text-indigo-600" />
              Gestão de Comissões de Vendas
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Apuração automatizada por pedido ou recebimento financeiro e liberação para pagamento.
            </p>
          </div>

          <button
            onClick={() => setRuleModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Configurar Regra de Comissão
          </button>
        </div>

        {/* Regras Ativas */}
        {rules.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Regras Configuradas por Vendedor
            </h3>
            <div className="flex flex-wrap gap-2">
              {rules.map((r) => {
                const seller = sellers.find((s) => s.id === r.seller_id);
                return (
                  <div key={r.id} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-bold text-slate-900">{seller?.nome || 'Vendedor'}</span>
                    <span className="text-emerald-600 font-extrabold">{r.percentage}%</span>
                    <span className="text-slate-500 text-[10px]">({r.calculation_basis})</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por vendedor ou pedido..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['TODOS', 'LIBERADA', 'PAGA', 'CANCELADA'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition shrink-0 ${
                  statusFilter === st
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela de Comissões */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Vendedor</th>
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4 text-right">Base de Cálculo</th>
                  <th className="py-3 px-4 text-center">Taxa</th>
                  <th className="py-3 px-4 text-right">Comissão</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Carregando comissões...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Nenhuma comissão encontrada.</td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-semibold text-slate-900">{c.seller_name}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{c.order_number || '---'}</td>
                      <td className="py-3 px-4 text-right font-medium text-slate-900">{formatCurrency(c.base_amount)}</td>
                      <td className="py-3 px-4 text-center font-bold text-indigo-600">{c.percentage}%</td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-600">{formatCurrency(c.commission_amount)}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.status === 'PAGA'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : c.status === 'CANCELADA'
                              ? 'bg-slate-100 text-slate-500 border border-slate-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {c.status === 'LIBERADA' && (
                          <button
                            onClick={() => handlePayCommission(c.id)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Configurar Regra */}
        {ruleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Percent className="w-5 h-5 text-indigo-600" />
                  Regra de Comissão
                </h3>
                <button onClick={() => setRuleModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateRule} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vendedor *</label>
                  <select
                    value={selectedSeller}
                    onChange={(e) => setSelectedSeller(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  >
                    <option value="">Selecione um vendedor...</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>{s.nome} ({s.cargo || s.perfil})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Percentual (%) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 font-bold shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Base de Cálculo *</label>
                  <select
                    value={basis}
                    onChange={(e) => setBasis(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 shadow-xs"
                  >
                    <option value="PEDIDO">Total do Pedido de Venda (Aprovação)</option>
                    <option value="RECEBIMENTO">Valor Efetivamente Recebido (Liquidação)</option>
                    <option value="MARGEM">Margem de Lucro</option>
                  </select>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRuleModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    {submitting ? 'Salvando...' : 'Salvar Regra'}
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
