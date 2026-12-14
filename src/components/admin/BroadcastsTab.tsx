'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Megaphone, 
  Plus, 
  Info, 
  AlertTriangle, 
  AlertOctagon, 
  Tag, 
  Check, 
  X, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  Eye, 
  RefreshCw, 
  Search, 
  Layers, 
  Calendar, 
  Clock, 
  Power,
  CheckCircle2,
  BellRing
} from 'lucide-react';
import { SaaSBroadcastBanner, BroadcastType } from '@/lib/db/types';

interface BroadcastModalState {
  isOpen: boolean;
  isEditing: boolean;
  id?: string;
  title: string;
  message: string;
  type: BroadcastType;
  target_plans: string[]; // se vazio, todos os planos
  link_url: string;
  link_text: string;
  is_active: boolean;
  expires_at: string;
}

const DEFAULT_MODAL_STATE: BroadcastModalState = {
  isOpen: false,
  isEditing: false,
  title: '',
  message: '',
  type: 'INFO',
  target_plans: [], // todos
  link_url: '',
  link_text: '',
  is_active: true,
  expires_at: '',
};

export default function BroadcastsTab() {
  const [broadcasts, setBroadcasts] = useState<SaaSBroadcastBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | BroadcastType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Modal State
  const [modalState, setModalState] = useState<BroadcastModalState>(DEFAULT_MODAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Exclusão
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Notificação toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchBroadcasts = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch('/api/saas/broadcasts');
      if (!res.ok) throw new Error('Erro ao buscar lista de comunicados');
      const data = await res.json();
      if (data.success) {
        setBroadcasts(data.broadcasts || []);
      }
    } catch {
      showToast('Não foi possível carregar os comunicados.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  // Métricas para os Cards
  const totalCount = broadcasts.length;
  const activeCount = broadcasts.filter((b) => b.is_active).length;
  const inactiveCount = totalCount - activeCount;
  const promoCount = broadcasts.filter((b) => b.type === 'PROMO').length;

  // Filtragem
  const filteredBroadcasts = useMemo(() => {
    return broadcasts.filter((b) => {
      if (typeFilter !== 'ALL' && b.type !== typeFilter) return false;
      if (statusFilter === 'ACTIVE' && !b.is_active) return false;
      if (statusFilter === 'INACTIVE' && b.is_active) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesTitle = b.title.toLowerCase().includes(q);
        const matchesMsg = b.message.toLowerCase().includes(q);
        if (!matchesTitle && !matchesMsg) return false;
      }

      return true;
    });
  }, [broadcasts, typeFilter, statusFilter, search]);

  // Alternar Status Ativo/Inativo
  const handleToggle = async (b: SaaSBroadcastBanner) => {
    const nextState = !b.is_active;

    // Atualização otimista
    setBroadcasts((prev) =>
      prev.map((item) => (item.id === b.id ? { ...item, is_active: nextState } : item))
    );

    try {
      const res = await fetch(`/api/saas/broadcasts/${b.id}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextState }),
      });

      if (!res.ok) {
        throw new Error('Falha ao alternar status');
      }
      showToast(nextState ? 'Comunicado ativado com sucesso!' : 'Comunicado desativado.');
    } catch {
      // Reverter se falhou
      setBroadcasts((prev) =>
        prev.map((item) => (item.id === b.id ? { ...item, is_active: b.is_active } : item))
      );
      showToast('Erro ao atualizar status do comunicado.');
    }
  };

  // Abrir Modal de Criação
  const handleOpenCreate = () => {
    setModalState({
      ...DEFAULT_MODAL_STATE,
      isOpen: true,
    });
    setModalError(null);
  };

  // Abrir Modal de Edição
  const handleOpenEdit = (b: SaaSBroadcastBanner) => {
    setModalState({
      isOpen: true,
      isEditing: true,
      id: b.id,
      title: b.title,
      message: b.message,
      type: b.type,
      target_plans: b.target_plans || [],
      link_url: b.link_url || '',
      link_text: b.link_text || '',
      is_active: b.is_active,
      expires_at: b.expires_at || '',
    });
    setModalError(null);
  };

  // Submeter Criação ou Edição
  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!modalState.title.trim()) {
      setModalError('O título do comunicado é obrigatório.');
      return;
    }
    if (!modalState.message.trim()) {
      setModalError('A mensagem do comunicado é obrigatória.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: modalState.title.trim(),
        message: modalState.message.trim(),
        type: modalState.type,
        target_plans: modalState.target_plans,
        link_url: modalState.link_url.trim() || undefined,
        link_text: modalState.link_text.trim() || undefined,
        is_active: modalState.is_active,
        expires_at: modalState.expires_at || undefined,
      };

      let res;
      if (modalState.isEditing && modalState.id) {
        res = await fetch(`/api/saas/broadcasts/${modalState.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/saas/broadcasts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar comunicado');
      }

      showToast(modalState.isEditing ? 'Comunicado atualizado!' : 'Comunicado publicado com sucesso!');
      setModalState(DEFAULT_MODAL_STATE);
      fetchBroadcasts(true);
    } catch (err: any) {
      setModalError(err.message || 'Erro inesperado.');
    } finally {
      setSubmitting(false);
    }
  };

  // Excluir Comunicado
  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/saas/broadcasts/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Erro ao excluir comunicado');
      setDeleteConfirmId(null);
      showToast('Comunicado removido com sucesso!');
      setBroadcasts((prev) => prev.filter((b) => b.id !== id));
    } catch (err: any) {
      showToast(err.message || 'Erro ao excluir comunicado.');
    } finally {
      setDeleting(false);
    }
  };

  // Helper de cores por tipo
  const getTypeBadge = (type: BroadcastType) => {
    switch (type) {
      case 'INFO':
        return {
          label: 'Informação',
          color: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
          icon: Info,
          bannerBg: 'bg-blue-950/80 border-blue-700/60 text-blue-100',
          btnBg: 'bg-blue-600 hover:bg-blue-500 text-white',
        };
      case 'WARNING':
        return {
          label: 'Aviso Importante',
          color: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
          icon: AlertTriangle,
          bannerBg: 'bg-amber-950/80 border-amber-700/60 text-amber-100',
          btnBg: 'bg-amber-600 hover:bg-amber-500 text-white',
        };
      case 'ALERT':
        return {
          label: 'Alerta Crítico',
          color: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
          icon: AlertOctagon,
          bannerBg: 'bg-rose-950/80 border-rose-700/60 text-rose-100',
          btnBg: 'bg-rose-600 hover:bg-rose-500 text-white',
        };
      case 'PROMO':
        return {
          label: 'Promoção / Novidade',
          color: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
          icon: Tag,
          bannerBg: 'bg-purple-950/80 border-purple-700/60 text-purple-100',
          btnBg: 'bg-purple-600 hover:bg-purple-500 text-white',
        };
    }
  };

  // Alternar checkbox de planos no modal
  const handleTogglePlan = (planId: string) => {
    setModalState((prev) => {
      if (planId === 'all') {
        return { ...prev, target_plans: [] };
      }

      let current = [...prev.target_plans];
      if (current.includes(planId)) {
        current = current.filter((p) => p !== planId);
      } else {
        current.push(planId);
      }
      return { ...prev, target_plans: current };
    });
  };

  return (
    <div className="space-y-8">
      {/* Toast flutuante */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-700 text-white text-xs px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#FF7A38]" />
            Central de Comunicados & Banners Globais
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Publique avisos de manutenção, novidades de versão ou comunicados comerciais no topo do portal de todas as distribuidoras.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchBroadcasts(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#FF7A38]' : ''}`} />
            <span>Atualizar</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-xs font-bold shadow-md shadow-orange-500/25 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Novo Comunicado</span>
          </button>
        </div>
      </div>

      {/* Cards no Topo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total de Comunicados</span>
            <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Megaphone className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-white">{totalCount}</span>
            <p className="text-[11px] text-slate-400 mt-1">Registrados no histórico</p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ativos em Exibição</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <BellRing className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-400">{activeCount}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Visíveis
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Aparecem no banner das distribuidoras</p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Desativados / Pausados</span>
            <span className="p-2 rounded-xl bg-slate-800 text-slate-400 border border-slate-700">
              <Power className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-slate-400">{inactiveCount}</span>
            <p className="text-[11px] text-slate-400 mt-1">Prontos para reativação</p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Novidades / Promos</span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Tag className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-purple-300">{promoCount}</span>
            <p className="text-[11px] text-slate-400 mt-1">Engajamento de produto e expansão</p>
          </div>
        </div>
      </div>

      {/* Lista / Tabela de Comunicados */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
        {/* Barra de Filtros */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar por título ou mensagem..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Filtro de Tipo */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-hidden focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">Todos os Tipos</option>
              <option value="INFO">Informação (INFO)</option>
              <option value="WARNING">Aviso (WARNING)</option>
              <option value="ALERT">Alerta (ALERT)</option>
              <option value="PROMO">Promoção (PROMO)</option>
            </select>

            {/* Filtro de Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-hidden focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">Todos os Status</option>
              <option value="ACTIVE">Apenas Ativos</option>
              <option value="INACTIVE">Apenas Inativos</option>
            </select>
          </div>
        </div>

        {/* Tabela */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold bg-slate-950/40">
                <th className="px-4 py-3">Tipo & Status</th>
                <th className="px-4 py-3">Conteúdo do Comunicado</th>
                <th className="px-4 py-3">Público-Alvo (Planos)</th>
                <th className="px-4 py-3">Botão de Ação</th>
                <th className="px-4 py-3">Criação / Expiração</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-400" />
                    Carregando comunicados...
                  </td>
                </tr>
              ) : filteredBroadcasts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum comunicado cadastrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredBroadcasts.map((item) => {
                  const typeCfg = getTypeBadge(item.type);
                  const Icon = typeCfg.icon;

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition">
                      {/* Tipo & Toggle Ativo */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${typeCfg.color}`}>
                            <Icon className="w-3.5 h-3.5" />
                            {typeCfg.label}
                          </span>
                        </div>

                        {/* Switch de Ativo/Inativo */}
                        <button
                          onClick={() => handleToggle(item)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            item.is_active
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/80 hover:bg-emerald-900/60'
                              : 'bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-300'
                          }`}
                          title={item.is_active ? 'Clique para desativar' : 'Clique para ativar'}
                        >
                          <Power className={`w-3 h-3 ${item.is_active ? 'text-emerald-400' : 'text-slate-600'}`} />
                          <span>{item.is_active ? 'Ativo no portal' : 'Desativado'}</span>
                        </button>
                      </td>

                      {/* Título & Mensagem */}
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-bold text-slate-200 text-sm mb-1">{item.title}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-2">{item.message}</div>
                      </td>

                      {/* Planos Alvo */}
                      <td className="px-4 py-3.5">
                        {!item.target_plans || item.target_plans.length === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            Todos os Planos
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {item.target_plans.map((p) => (
                              <span
                                key={p}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-slate-950 text-indigo-300 border border-slate-800"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Botão de Ação */}
                      <td className="px-4 py-3.5 text-[11px]">
                        {item.link_url ? (
                          <div className="flex items-center gap-1.5 text-indigo-400 truncate max-w-[150px]">
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-medium truncate">{item.link_text || 'Acessar Link'}</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 italic">Sem botão</span>
                        )}
                      </td>

                      {/* Criação & Expiração */}
                      <td className="px-4 py-3.5 text-[11px] text-slate-400">
                        <div>Criado: {new Date(item.created_at).toLocaleDateString('pt-BR')}</div>
                        {item.expires_at ? (
                          <div className="text-amber-400 text-[10px] mt-0.5">
                            Expira: {new Date(item.expires_at).toLocaleDateString('pt-BR')}
                          </div>
                        ) : (
                          <div className="text-slate-500 text-[10px] mt-0.5">Sem expiração</div>
                        )}
                      </td>

                      {/* Ações: Editar e Excluir */}
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                            title="Editar comunicado"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setDeleteConfirmId(item.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 hover:text-rose-400 text-slate-400 transition cursor-pointer"
                            title="Excluir comunicado"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CRIAR OU EDITAR COMUNICADO */}
      {modalState.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            {/* Header Modal */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {modalState.isEditing ? 'Editar Comunicado Global' : 'Novo Comunicado Global'}
                  </h3>
                  <p className="text-[11px] text-slate-400">Exibido no topo do painel das distribuidoras</p>
                </div>
              </div>
              <button
                onClick={() => setModalState(DEFAULT_MODAL_STATE)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulário com Scroll */}
            <form onSubmit={handleSubmitModal} className="p-6 space-y-5 overflow-y-auto flex-1">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Título */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">
                  Título do Comunicado <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Manutenção Programada de Servidores no Domingo"
                  value={modalState.title}
                  onChange={(e) => setModalState({ ...modalState, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Mensagem */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">
                  Mensagem Explicativa <span className="text-rose-400">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Ex: Entre 02:00 e 04:00 da manhã realizaremos uma atualização de performance. O sistema poderá apresentar breves oscilações."
                  value={modalState.message}
                  onChange={(e) => setModalState({ ...modalState, message: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Tipo de Comunicado */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">Tipo de Alerta & Cor</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(['INFO', 'WARNING', 'ALERT', 'PROMO'] as BroadcastType[]).map((t) => {
                    const cfg = getTypeBadge(t);
                    const isSelected = modalState.type === t;
                    const Icon = cfg.icon;
                    return (
                      <button
                        type="button"
                        key={t}
                        onClick={() => setModalState({ ...modalState, type: t })}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition cursor-pointer ${
                          isSelected
                            ? `${cfg.color} bg-slate-950 ring-2 ring-indigo-500`
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Planos Alvo */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">Segmentação por Planos</label>
                <div className="flex flex-wrap gap-2 text-xs">
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={modalState.target_plans.length === 0}
                      onChange={() => handleTogglePlan('all')}
                      className="rounded accent-indigo-600"
                    />
                    <span>Todos os Planos</span>
                  </label>

                  {['starter', 'pro', 'enterprise'].map((p) => {
                    const checked = modalState.target_plans.includes(p);
                    return (
                      <label
                        key={p}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border cursor-pointer transition ${
                          checked
                            ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800'
                            : 'bg-slate-950 text-slate-400 border-slate-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleTogglePlan(p)}
                          className="rounded accent-indigo-600"
                        />
                        <span className="uppercase font-mono font-semibold">{p}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Link de Ação Opcional */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">Link de Ação / URL (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: /vendas ou https://..."
                    value={modalState.link_url}
                    onChange={(e) => setModalState({ ...modalState, link_url: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">Texto do Botão (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ex: Saiba Mais ou Conhecer Agora"
                    value={modalState.link_text}
                    onChange={(e) => setModalState({ ...modalState, link_text: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Ativo & Expiração */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <input
                    type="checkbox"
                    id="modal-active-toggle"
                    checked={modalState.is_active}
                    onChange={(e) => setModalState({ ...modalState, is_active: e.target.checked })}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                  />
                  <label htmlFor="modal-active-toggle" className="text-xs font-bold text-slate-200 cursor-pointer">
                    Publicar Ativo Imediatamente
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-400">Data de Expiração (Opcional)</label>
                  <input
                    type="date"
                    value={modalState.expires_at}
                    onChange={(e) => setModalState({ ...modalState, expires_at: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Live Preview */}
              <div className="pt-2">
                <label className="text-xs font-bold text-slate-400 flex items-center gap-1.5 mb-2">
                  <Eye className="w-3.5 h-3.5 text-indigo-400" />
                  Pré-visualização do Banner no Painel do Cliente:
                </label>
                {(() => {
                  const previewCfg = getTypeBadge(modalState.type);
                  const PreviewIcon = previewCfg.icon;
                  return (
                    <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg ${previewCfg.bannerBg}`}>
                      <div className="flex items-start gap-2.5">
                        <PreviewIcon className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold">{modalState.title || 'Título do comunicado aqui'}</div>
                          <div className="text-[11px] opacity-90 mt-0.5">
                            {modalState.message || 'A mensagem explicativa será exibida desta forma para os usuários.'}
                          </div>
                        </div>
                      </div>

                      {modalState.link_url && (
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 self-start sm:self-auto cursor-default shadow-xs ${previewCfg.btnBg}`}>
                          {modalState.link_text || 'Acessar'}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Botões do Modal */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalState(DEFAULT_MODAL_STATE)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition cursor-pointer flex items-center gap-2"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalState.isEditing ? 'Salvar Alterações' : 'Publicar Comunicado'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAÇÃO DE EXCLUSÃO */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Excluir Comunicado?</h3>
            <p className="text-xs text-slate-400 mb-6">
              Esta ação removerá o banner definitivamente de todas as distribuidoras. Essa ação não pode ser desfeita.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                {deleting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirmar Exclusão</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
