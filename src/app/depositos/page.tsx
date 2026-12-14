'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Warehouse, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Power, 
  MapPin, 
  Layers, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

interface WarehouseItem {
  id: string;
  nome: string;
  codigo: string;
  descricao?: string;
  endereco?: string;
  responsavel?: string;
  status: 'ATIVO' | 'INATIVO';
  locationsCount: number;
  created_at: string;
}

export default function DepositosPage() {
  const { hasPermission } = useAuth();
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ATIVO' | 'INATIVO'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseItem | null>(null);
  const [formNome, setFormNome] = useState('');
  const [formCodigo, setFormCodigo] = useState('');
  const [formDescricao, setFormDescricao] = useState('');
  const [formEndereco, setFormEndereco] = useState('');
  const [formResponsavel, setFormResponsavel] = useState('');
  const [formStatus, setFormStatus] = useState<'ATIVO' | 'INATIVO'>('ATIVO');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canCreate = hasPermission('WAREHOUSE_CREATE');
  const canEdit = hasPermission('WAREHOUSE_EDIT');
  const canDisable = hasPermission('WAREHOUSE_DISABLE');

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/depositos');
      const data = await res.json();
      if (res.ok) {
        setWarehouses(data.warehouses || []);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao carregar depósitos.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Falha na conexão ao carregar depósitos.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const openCreateModal = () => {
    setEditingWarehouse(null);
    setFormNome('');
    setFormCodigo('');
    setFormDescricao('');
    setFormEndereco('');
    setFormResponsavel('');
    setFormStatus('ATIVO');
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (wh: WarehouseItem) => {
    setEditingWarehouse(wh);
    setFormNome(wh.nome);
    setFormCodigo(wh.codigo);
    setFormDescricao(wh.descricao || '');
    setFormEndereco(wh.endereco || '');
    setFormResponsavel(wh.responsavel || '');
    setFormStatus(wh.status);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim()) {
      setModalError('O nome do depósito é obrigatório.');
      return;
    }
    if (!formCodigo.trim()) {
      setModalError('O código do depósito é obrigatório.');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);

      const url = editingWarehouse ? `/api/depositos/${editingWarehouse.id}` : '/api/depositos';
      const method = editingWarehouse ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: formNome.trim(),
          codigo: formCodigo.trim().toUpperCase(),
          descricao: formDescricao.trim(),
          endereco: formEndereco.trim(),
          responsavel: formResponsavel.trim(),
          status: formStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || 'Não foi possível salvar o depósito.');
        return;
      }

      setIsModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingWarehouse ? 'Depósito atualizado com sucesso!' : 'Depósito cadastrado com sucesso!',
      });
      fetchWarehouses();
    } catch {
      setModalError('Erro de conexão com o servidor.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleStatus = async (wh: WarehouseItem) => {
    try {
      const nextStatus = wh.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
      const res = await fetch(`/api/depositos/${wh.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Depósito ${nextStatus === 'ATIVO' ? 'ativado' : 'desativado'} com sucesso!`,
        });
        fetchWarehouses();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao alterar status.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  const handleDelete = async (wh: WarehouseItem) => {
    if (!confirm(`Deseja realmente excluir o depósito "${wh.nome}" (${wh.codigo})? Se houver movimentações, ele só poderá ser desativado.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/depositos/${wh.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Depósito excluído com sucesso!' });
        fetchWarehouses();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao excluir depósito.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  const filtered = warehouses.filter((wh) => {
    const matchesSearch =
      wh.nome.toLowerCase().includes(search.toLowerCase()) ||
      wh.codigo.toLowerCase().includes(search.toLowerCase()) ||
      (wh.responsavel && wh.responsavel.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = statusFilter === 'all' ? true : wh.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <AppLayout requiredPermission="WAREHOUSE_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Warehouse className="w-7 h-7 text-blue-600" />
              Depósitos & Galpões
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Cadastre e organize as unidades físicas de estocagem da sua distribuidora.
            </p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Depósito
            </button>
          )}
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-lg flex items-center justify-between text-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 text-sm font-semibold ml-4"
            >
              &times;
            </button>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome, código ou responsável..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 bg-white"
            >
              <option value="all">Todos os Status</option>
              <option value="ATIVO">Somente Ativos</option>
              <option value="INATIVO">Somente Inativos</option>
            </select>
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando depósitos...</p>
            </div>
          ) : warehouses.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
                <Warehouse className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">Nenhum depósito cadastrado</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Cadastre seus armazéns ou galpões para começar a registrar localizações físicas e saldos de estoque.
              </p>
              {canCreate && (
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Cadastrar depósito
                </button>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Nenhum depósito encontrado com os filtros aplicados.</p>
              <button
                onClick={() => { setSearch(''); setStatusFilter('all'); }}
                className="mt-3 text-sm text-blue-600 hover:underline"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Depósito</th>
                    <th className="px-6 py-3">Código</th>
                    <th className="px-6 py-3">Responsável</th>
                    <th className="px-6 py-3 text-center">Locais Físicos</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((wh) => (
                    <tr key={wh.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          <Warehouse className="w-4 h-4 text-blue-600 shrink-0" />
                          {wh.nome}
                        </div>
                        {wh.endereco && (
                          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {wh.endereco}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                          {wh.codigo}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-xs">
                        {wh.responsavel || <span className="text-slate-300 italic">Não informado</span>}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link
                          href={`/depositos/${wh.id}/localizacoes`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200"
                        >
                          <Layers className="w-3.5 h-3.5 text-blue-500" />
                          <span>{wh.locationsCount} local(is)</span>
                          <ArrowRight className="w-3 h-3 text-blue-400" />
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            wh.status === 'ATIVO'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {wh.status === 'ATIVO' ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/depositos/${wh.id}/localizacoes`}
                            title="Gerenciar Localizações Físicas"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          >
                            <Layers className="w-4 h-4" />
                          </Link>

                          {canEdit && (
                            <button
                              onClick={() => openEditModal(wh)}
                              title="Editar Depósito"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}

                          {canDisable && (
                            <button
                              onClick={() => handleToggleStatus(wh)}
                              title={wh.status === 'ATIVO' ? 'Desativar Depósito' : 'Ativar Depósito'}
                              className={`p-1.5 rounded-md transition-colors ${
                                wh.status === 'ATIVO'
                                  ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                  : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}

                          {canDisable && (
                            <button
                              onClick={() => handleDelete(wh)}
                              title="Excluir Depósito (se sem movimentações)"
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Cadastro / Edição */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-semibold text-slate-900">
                  {editingWarehouse ? 'Editar Depósito' : 'Novo Depósito / Armazém'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Nome do Depósito <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formNome}
                      onChange={(e) => setFormNome(e.target.value)}
                      placeholder="Ex: Depósito Principal, Galpão 02..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Código Único <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formCodigo}
                      onChange={(e) => setFormCodigo(e.target.value)}
                      placeholder="Ex: DEP-01"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Endereço / Localização Física
                  </label>
                  <input
                    type="text"
                    value={formEndereco}
                    onChange={(e) => setFormEndereco(e.target.value)}
                    placeholder="Ex: Rua Central, 500 - Galpão B"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Responsável pelo Armazém
                  </label>
                  <input
                    type="text"
                    value={formResponsavel}
                    onChange={(e) => setFormResponsavel(e.target.value)}
                    placeholder="Ex: Marcos Souza (Gerente Operacional)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Descrição (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={formDescricao}
                    onChange={(e) => setFormDescricao(e.target.value)}
                    placeholder="Finalidade deste depósito, tipo de mercadorias..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="warehouseActive"
                    checked={formStatus === 'ATIVO'}
                    onChange={(e) => setFormStatus(e.target.checked ? 'ATIVO' : 'INATIVO')}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="warehouseActive" className="text-sm font-medium text-slate-700">
                    Depósito Ativo (habilitado para armazenagem e movimentações)
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
                  >
                    {modalLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingWarehouse ? 'Salvar Alterações' : 'Criar Depósito'}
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
