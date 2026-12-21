'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  UserCheck, 
  Settings, 
  CheckCircle2, 
  Percent, 
  Shield, 
  Mail, 
  Briefcase,
  AlertCircle
} from 'lucide-react';

interface SellerItem {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  perfil: string;
  status: string;
  sales_profile: {
    commission_rate: number;
    max_discount_rate: number;
    status: 'ATIVO' | 'INATIVO';
  };
}

export default function VendedoresPage() {
  const [sellers, setSellers] = useState<SellerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSeller, setEditingSeller] = useState<SellerItem | null>(null);
  const [commissionRate, setCommissionRate] = useState('');
  const [maxDiscountRate, setMaxDiscountRate] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSellers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/vendedores');
      if (res.ok) {
        const data = await res.json();
        setSellers(data.sellers || []);
      }
    } catch (err) {
      console.error('Erro ao carregar vendedores:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSellers();
  }, []);

  const handleOpenConfig = (seller: SellerItem) => {
    setEditingSeller(seller);
    setCommissionRate(String(seller.sales_profile.commission_rate || 0));
    setMaxDiscountRate(String(seller.sales_profile.max_discount_rate || 10));
    setMsg(null);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSeller) return;

    try {
      setSaving(true);
      const res = await fetch('/api/vendedores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: editingSeller.id,
          commission_rate: Number(commissionRate) || 0,
          max_discount_rate: Number(maxDiscountRate) || 0,
        }),
      });

      if (res.ok) {
        setMsg({ type: 'success', text: `Perfil comercial de ${editingSeller.nome} atualizado!` });
        setEditingSeller(null);
        fetchSellers();
      } else {
        const d = await res.json();
        setMsg({ type: 'error', text: d.error || 'Erro ao salvar configuração' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Erro ao salvar perfil comercial' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout requiredPermission="SELLERS_VIEW">
      <div className="space-y-3.5">
        {/* Cabeçalho */}
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600" />
            Equipe Comercial & Vendedores
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Gestão de vendedores da distribuidora, alçada máxima de desconto e taxas de comissão.
          </p>
        </div>

        {msg && (
          <div
            className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${
              msg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {msg.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
            <span>{msg.text}</span>
          </div>
        )}

        {/* Tabela de Vendedores */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando equipe comercial...
            </div>
          ) : sellers.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              Nenhum usuário cadastrado com permissões de venda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-xs text-slate-600 font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Vendedor / Usuário</th>
                    <th className="py-3.5 px-4">Cargo / Perfil</th>
                    <th className="py-3.5 px-4">Comissão (%)</th>
                    <th className="py-3.5 px-4">Desconto Máximo Permitido</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Configurar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sellers.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{s.nome}</div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{s.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <div className="font-semibold text-slate-800">{s.cargo}</div>
                        <span className="text-slate-500">{s.perfil}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-blue-600">
                        {s.sales_profile.commission_rate.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-purple-600">
                        {s.sales_profile.max_discount_rate.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          s.status === 'ATIVO' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenConfig(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-blue-700 rounded-lg text-xs font-semibold border border-slate-200 shadow-xs transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          Parâmetros
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Configuração de Parâmetros Comerciais */}
        {editingSeller && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-3.5 space-y-4 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Percent className="w-5 h-5 text-blue-600" />
                  Alçadas Comerciais
                </h3>
                <button onClick={() => setEditingSeller(null)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                  ✕
                </button>
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900">{editingSeller.nome}</p>
                <p className="text-xs text-slate-500">{editingSeller.cargo} • {editingSeller.email}</p>
              </div>

              <form onSubmit={handleSaveConfig} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Taxa Padrão de Comissão (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  />
                  <span className="text-slate-500 text-xs mt-1 block">
                    Registrado nos pedidos para apuração e relatórios de vendas.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Desconto Máximo Permitido Sem Aprovação (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={maxDiscountRate}
                    onChange={(e) => setMaxDiscountRate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  />
                  <span className="text-slate-500 text-xs mt-1 block">
                    Pedidos com desconto acima desta margem entram como &quot;Aguardando Aprovação&quot;.
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingSeller(null)}
                    className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium shadow-xs transition"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Salvando...' : 'Salvar Parâmetros'}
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
