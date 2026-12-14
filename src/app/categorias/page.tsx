'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { useAuth } from '@/components/layout/AppLayout';
import { 
  FolderTree, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Power, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Layers,
  X,
  Sparkles
} from 'lucide-react';

interface CategoryItem {
  id: string;
  name: string;
  nome?: string;
  description?: string;
  descricao?: string;
  active: boolean;
  status?: string;
  productCount: number;
  product_count?: number;
  created_at: string;
}

export default function CategoriasPage() {
  const { hasPermission, user } = useAuth();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Status feedback
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [seeding, setSeeding] = useState(false);

  const isAdminOrManager = Boolean(
    user?.is_super_admin ||
    user?.perfil === 'SUPER_ADMIN' ||
    user?.role === 'SUPER_ADMIN' ||
    user?.perfil === 'ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.perfil === 'GESTOR'
  );

  const canCreate = isAdminOrManager || hasPermission('categories:create') || hasPermission('CATEGORIES_CREATE');
  const canEdit = isAdminOrManager || hasPermission('categories:edit') || hasPermission('CATEGORIES_EDIT');
  const canDelete = isAdminOrManager || hasPermission('categories:delete') || hasPermission('CATEGORIES_DELETE');

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/categorias');
      const data = await res.json();
      if (res.ok) {
        const raw = (data.categories || []) as any[];
        const mapped: CategoryItem[] = raw.map((c) => ({
          id: c.id,
          name: c.name || c.nome || 'Sem Nome',
          nome: c.nome || c.name || 'Sem Nome',
          description: c.description || c.descricao || '',
          descricao: c.descricao || c.description || '',
          active: c.active !== undefined ? c.active : (c.status === 'ATIVO'),
          status: c.status || (c.active ? 'ATIVO' : 'INATIVO'),
          productCount: c.productCount ?? c.product_count ?? 0,
          product_count: c.product_count ?? c.productCount ?? 0,
          created_at: c.created_at,
        }));
        setCategories(mapped);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao carregar categorias.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Falha na conexão ao carregar categorias.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormName('');
    setFormDescription('');
    setFormActive(true);
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormDescription(cat.description || '');
    setFormActive(cat.active);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setModalError('O nome da categoria é obrigatório.');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);

      const url = editingCategory ? `/api/categorias/${editingCategory.id}` : '/api/categorias';
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: formName.trim(),
          name: formName.trim(),
          descricao: formDescription.trim(),
          description: formDescription.trim(),
          status: formActive ? 'ATIVO' : 'INATIVO',
          active: formActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || 'Não foi possível salvar a categoria.');
        return;
      }

      setIsModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingCategory ? 'Categoria atualizada com sucesso!' : 'Categoria cadastrada com sucesso!',
      });
      fetchCategories();
    } catch {
      setModalError('Erro de conexão ao salvar.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleStatus = async (cat: CategoryItem) => {
    try {
      const nextActive = !cat.active;
      const res = await fetch(`/api/categorias/${cat.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextActive ? 'ATIVO' : 'INATIVO',
          active: nextActive,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Categoria ${nextActive ? 'ativada' : 'desativada'} com sucesso!`,
        });
        fetchCategories();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao alterar status.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  const handleSeedPresets = async () => {
    try {
      setSeeding(true);
      const res = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seed_defaults' }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: data.message || 'Categorias recomendadas criadas com sucesso!',
        });
        fetchCategories();
      } else {
        setFeedback({
          type: 'error',
          message: data.error || 'Erro ao provisionar categorias padrão.',
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Falha de conexão ao provisionar categorias.' });
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!confirm(`Tem certeza que deseja excluir a categoria "${cat.name}"? Esta ação é irreversível.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/categorias/${cat.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Categoria excluída com sucesso!' });
        fetchCategories();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao excluir categoria.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  // Filtragem local
  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.name.toLowerCase().includes(search.toLowerCase()) ||
      (cat.description && cat.description.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'active'
        ? cat.active
        : !cat.active;

    return matchesSearch && matchesStatus;
  });

  return (
    <AppLayout requiredPermission="CATEGORIES_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FolderTree className="w-7 h-7 text-blue-600" />
              Categorias de Produtos
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Classifique o catálogo de produtos da sua distribuidora para organização e buscas eficientes.
            </p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Nova Categoria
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

        {/* Filters and Controls */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="all">Todas</option>
              <option value="active">Somente Ativas</option>
              <option value="inactive">Somente Inativas</option>
            </select>
          </div>
        </div>

        {/* Main Content / Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando categorias...</p>
            </div>
          ) : categories.length === 0 ? (
            /* Estado vazio quando não há registros no sistema */
            <div className="p-10 text-center max-w-lg mx-auto">
              <div className="w-14 h-14 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-600 shadow-xs">
                <FolderTree className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Você ainda não possui categorias cadastradas
              </h3>
              <p className="text-sm text-slate-500 mt-2 mb-6 leading-relaxed">
                As categorias organizam o catálogo da sua distribuidora e são indispensáveis para cadastrar produtos e movimentar o estoque.
              </p>
              {canCreate ? (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={openCreateModal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-blue-500/20 active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Cadastrar Primeira Categoria
                  </button>
                  <button
                    onClick={handleSeedPresets}
                    disabled={seeding}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-all active:scale-95 border border-slate-200 disabled:opacity-50 cursor-pointer"
                  >
                    {seeding ? (
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-amber-500" />
                    )}
                    Criar Pacote Recomendado (5 Categorias)
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                  Seu perfil de usuário possui apenas acesso de consulta. Solicite a um administrador o cadastro das categorias.
                </div>
              )}
            </div>
          ) : filteredCategories.length === 0 ? (
            /* Estado quando a busca não encontrou nada */
            <div className="p-12 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Nenhuma categoria encontrada para os filtros aplicados.</p>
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
                    <th className="px-6 py-3">Nome</th>
                    <th className="px-6 py-3">Descrição</th>
                    <th className="px-6 py-3 text-center">Qtd. Produtos</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Criado em</th>
                    <th className="px-6 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900 flex items-center gap-2">
                        <FolderTree className="w-4 h-4 text-blue-500 shrink-0" />
                        {cat.name}
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate text-slate-500">
                        {cat.description || <span className="text-slate-300 italic">Sem descrição</span>}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          <Layers className="w-3 h-3 text-slate-400" />
                          {cat.productCount}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            cat.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {cat.active ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-xs text-slate-500">
                        {new Date(cat.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {canEdit && (
                            <>
                              <button
                                onClick={() => openEditModal(cat)}
                                title="Editar Categoria"
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleToggleStatus(cat)}
                                title={cat.active ? 'Desativar Categoria' : 'Ativar Categoria'}
                                className={`p-1.5 rounded-md transition-colors ${
                                  cat.active
                                    ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                    : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                <Power className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(cat)}
                              title={
                                cat.productCount > 0
                                  ? 'Não é possível excluir: existem produtos vinculados'
                                  : 'Excluir Categoria'
                              }
                              disabled={cat.productCount > 0}
                              className={`p-1.5 rounded-md transition-colors ${
                                cat.productCount > 0
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                              }`}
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

        {/* Modal Criar / Editar */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-semibold text-slate-900">
                  {editingCategory ? 'Editar Categoria' : 'Cadastrar Nova Categoria'}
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

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nome da Categoria <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ex: Bebidas, Alimentos, Limpeza..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-slate-500 mt-1">O nome deve ser único na organização.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Descrição (Opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Breve descrição dos tipos de itens pertencentes a esta categoria..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="formActive"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500"
                  />
                  <label htmlFor="formActive" className="text-sm font-medium text-slate-700">
                    Categoria Ativa (disponível para cadastro de produtos)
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
                    {editingCategory ? 'Salvar Alterações' : 'Criar Categoria'}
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
