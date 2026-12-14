'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ClipboardCheck, 
  Plus, 
  Warehouse, 
  Layers, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  X, 
  Clock, 
  Check, 
  Ban, 
  Eye, 
  Save, 
  AlertTriangle,
  Play,
  History,
  Barcode
} from 'lucide-react';
import { InventoryStatus } from '@/lib/db/types';

interface InventorySessionItem {
  id: string;
  nome: string;
  warehouse_id: string;
  deposito_nome: string;
  responsavel_nome: string;
  tipo: 'COMPLETO' | 'PARCIAL';
  status: InventoryStatus;
  totalItens: number;
  itensContados: number;
  itensDivergentes: number;
  created_at: string;
}

interface InventoryItemDetail {
  id: string;
  product_id: string;
  produto_nome: string;
  produto_sku: string;
  produto_unidade: string;
  localizacao_codigo: string;
  quantidade_sistema: number;
  quantidade_contada?: number;
  diferenca?: number;
  status_contagem: 'PENDENTE' | 'CONTADO' | 'RECONTAGEM';
  motivo_divergencia?: string;
  observacao?: string;
  contado_por_nome?: string;
  contado_em?: string;
}

export default function InventarioPage() {
  const { hasPermission } = useAuth();
  const [sessions, setSessions] = useState<InventorySessionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Criar Inventário
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formNome, setFormNome] = useState('');
  const [formWarehouseId, setFormWarehouseId] = useState('');
  const [formTipo, setFormTipo] = useState<'COMPLETO' | 'PARCIAL'>('COMPLETO');
  const [formObservacao, setFormObservacao] = useState('');
  const [warehouses, setWarehouses] = useState<any[]>([]);

  // Modal de Execução de Contagem
  const [activeSession, setActiveSession] = useState<any | null>(null);
  const [sessionItems, setSessionItems] = useState<InventoryItemDetail[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [countingInput, setCountingInput] = useState<Record<string, string>>({});

  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canCreate = hasPermission('INVENTORY_CREATE');
  const canCount = hasPermission('INVENTORY_COUNT');
  const canApprove = hasPermission('INVENTORY_APPROVE');
  const canCancel = hasPermission('INVENTORY_CANCEL');

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/inventario');
      const data = await res.json();
      if (res.ok) {
        setSessions(data.sessions || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao carregar sessões de inventário.' });
    } finally {
      setLoading(false);
    }
  };

  const loadWarehouses = async () => {
    try {
      const res = await fetch('/api/depositos');
      const data = await res.json();
      const active = (data.warehouses || []).filter((w: any) => w.status === 'ATIVO');
      setWarehouses(active);
      if (active.length > 0) setFormWarehouseId(active[0].id);
    } catch {}
  };

  useEffect(() => {
    fetchSessions();
    loadWarehouses();
  }, []);

  const openCreateModal = () => {
    setFormNome(`Inventário Geral ${new Date().toLocaleDateString('pt-BR')}`);
    setFormTipo('COMPLETO');
    setFormObservacao('');
    setModalError(null);
    setIsCreateModalOpen(true);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim() || !formWarehouseId) {
      setModalError('Nome e depósito são obrigatórios.');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);

      const res = await fetch('/api/inventario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: formNome.trim(),
          warehouse_id: formWarehouseId,
          tipo: formTipo,
          observacao: formObservacao.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || 'Erro ao abrir inventário.');
        return;
      }

      setIsCreateModalOpen(false);
      setFeedback({
        type: 'success',
        message: `Sessão de inventário "${data.session.nome}" iniciada com ${data.itemsCount} itens a conferir!`,
      });
      fetchSessions();
    } catch {
      setModalError('Erro de conexão ao salvar.');
    } finally {
      setModalLoading(false);
    }
  };

  // Abrir tela de contagem/análise da sessão
  const openSessionDetail = async (session: InventorySessionItem) => {
    try {
      setLoadingItems(true);
      setActiveSession(session);
      const res = await fetch(`/api/inventario/${session.id}`);
      const data = await res.json();
      if (res.ok) {
        setSessionItems(data.items || []);
        // Preenche inputs com quantidades contadas existentes
        const initialInputs: Record<string, string> = {};
        (data.items || []).forEach((it: any) => {
          if (it.quantidade_contada !== undefined) {
            initialInputs[it.id] = it.quantidade_contada.toString();
          }
        });
        setCountingInput(initialInputs);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao abrir detalhes da contagem.' });
    } finally {
      setLoadingItems(false);
    }
  };

  const handleSaveItemCount = async (item: InventoryItemDetail) => {
    const val = countingInput[item.id];
    if (val === undefined || val === '') return;
    const qty = parseFloat(val);
    if (isNaN(qty) || qty < 0) {
      alert('Informe uma quantidade contada válida.');
      return;
    }

    try {
      const res = await fetch(`/api/inventario/${activeSession.id}/contagem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: item.id,
          quantidade_contada: qty,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        // Atualiza item na lista local
        setSessionItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, ...data.item } : it))
        );
      } else {
        alert(data.error || 'Erro ao registrar contagem.');
      }
    } catch {
      alert('Erro de conexão com o servidor.');
    }
  };

  const handleApproveSession = async () => {
    if (!confirm('Deseja realmente aprovar e conciliar este inventário? Os saldos de estoque serão ajustados automaticamente no banco.')) {
      return;
    }

    try {
      const res = await fetch(`/api/inventario/${activeSession.id}/aprovar`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Inventário aprovado e ajustes de saldo lançados com sucesso!' });
        setActiveSession(null);
        fetchSessions();
      } else {
        alert(data.error || 'Erro ao aprovar inventário.');
      }
    } catch {
      alert('Erro na conexão com o servidor.');
    }
  };

  const handleCancelSession = async () => {
    if (!confirm('Deseja cancelar este inventário? Nenhuma alteração de estoque será realizada.')) {
      return;
    }

    try {
      const res = await fetch(`/api/inventario/${activeSession.id}/cancelar`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Inventário cancelado com sucesso.' });
        setActiveSession(null);
        fetchSessions();
      } else {
        alert(data.error || 'Erro ao cancelar inventário.');
      }
    } catch {
      alert('Erro na conexão com o servidor.');
    }
  };

  return (
    <AppLayout requiredPermission="INVENTORY_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ClipboardCheck className="w-7 h-7 text-blue-600" />
              Inventário Operacional & Contagem
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Conferência física periódica de armazém, identificação de divergências e conciliação auditada de saldos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canCreate && (
              <button
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-xs cursor-pointer active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                Novo Inventário
              </button>
            )}
          </div>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-xl flex items-center justify-between text-sm ${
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

        {/* Tabela de Sessões de Inventário */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando sessões de inventário...</p>
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">Nenhum inventário realizado</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Abra uma sessão de inventário para iniciar a contagem física das localizações e ajustar divergências.
              </p>
              {canCreate ? (
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-xs cursor-pointer active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  Abrir Primeiro Inventário
                </button>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 text-center max-w-sm mx-auto">
                  Aguardando abertura de sessão de inventário por um Administrador, Gestor ou Estoquista.
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Sessão / Nome</th>
                    <th className="px-6 py-3">Depósito</th>
                    <th className="px-6 py-3">Tipo</th>
                    <th className="px-6 py-3 text-center">Progresso Contagem</th>
                    <th className="px-6 py-3 text-center">Divergências</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{s.nome}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Aberto em {new Date(s.created_at).toLocaleDateString('pt-BR')} por {s.responsavel_nome}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-800">
                        {s.deposito_nome}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {s.tipo}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-xs">
                        <span className="font-semibold text-slate-800">
                          {s.itensContados} / {s.totalItens}
                        </span>{' '}
                        itens
                      </td>
                      <td className="px-6 py-4 text-center">
                        {s.itensDivergentes > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            {s.itensDivergentes} divergência(s)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {s.status === 'EM_CONTAGEM' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Em Contagem
                          </span>
                        ) : s.status === 'EM_ANALISE' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            Em Análise
                          </span>
                        ) : s.status === 'FINALIZADO' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Aprovado & Conciliado
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Cancelado
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openSessionDetail(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors border border-blue-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{s.status === 'FINALIZADO' || s.status === 'CANCELADO' ? 'Ver Resultado' : 'Executar Contagem'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Criação de Inventário */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-semibold text-slate-900">Iniciar Sessão de Inventário</h3>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSession} className="p-6 space-y-4">
                {modalError && (
                  <div className="p-3 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Título / Identificação do Inventário <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formNome}
                    onChange={(e) => setFormNome(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Depósito a Ser Inventariado <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formWarehouseId}
                    onChange={(e) => setFormWarehouseId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nome} ({w.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Escopo do Inventário
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormTipo('COMPLETO')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        formTipo === 'COMPLETO'
                          ? 'bg-blue-50 text-blue-700 border-blue-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Inventário Completo
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormTipo('PARCIAL')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                        formTipo === 'PARCIAL'
                          ? 'bg-blue-50 text-blue-700 border-blue-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Inventário Parcial
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Observações Operacionais
                  </label>
                  <textarea
                    rows={2}
                    value={formObservacao}
                    onChange={(e) => setFormObservacao(e.target.value)}
                    placeholder="Instruções para os conferentes..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
                  >
                    {modalLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Abrir Inventário
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal / Painel de Execução de Contagem */}
        {activeSession && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{activeSession.nome}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Depósito: <strong>{activeSession.deposito_nome}</strong> | Status:{' '}
                    <span className="font-bold text-blue-700">{activeSession.status}</span>
                  </div>
                </div>
                <button
                  onClick={() => setActiveSession(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {loadingItems ? (
                  <div className="p-12 text-center text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
                    <p className="text-sm">Carregando itens para contagem...</p>
                  </div>
                ) : sessionItems.length === 0 ? (
                  <div className="p-8 text-center text-slate-500 text-sm">
                    Nenhum item vinculado a este inventário.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                        <tr>
                          <th className="px-4 py-3">Produto & SKU</th>
                          <th className="px-4 py-3">Localização</th>
                          <th className="px-4 py-3 text-right">Qtd. Sistema</th>
                          <th className="px-4 py-3 text-center w-36">Qtd. Contada</th>
                          <th className="px-4 py-3 text-right">Diferença</th>
                          <th className="px-4 py-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sessionItems.map((item) => {
                          const isFinalized = activeSession.status === 'FINALIZADO' || activeSession.status === 'CANCELADO';
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/80">
                              <td className="px-4 py-3 font-medium text-slate-900">
                                <div>{item.produto_nome}</div>
                                <div className="font-mono text-slate-400">{item.produto_sku}</div>
                              </td>
                              <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                                {item.localizacao_codigo}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-slate-700">
                                {item.quantidade_sistema} {item.produto_unidade}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {isFinalized ? (
                                  <span className="font-bold text-slate-900">
                                    {item.quantidade_contada ?? '—'}
                                  </span>
                                ) : (
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    placeholder="0"
                                    value={countingInput[item.id] ?? ''}
                                    onChange={(e) =>
                                      setCountingInput({ ...countingInput, [item.id]: e.target.value })
                                    }
                                    className="w-24 px-2 py-1 text-center font-bold border border-slate-300 rounded text-slate-900 focus:ring-2 focus:ring-blue-500"
                                  />
                                )}
                              </td>
                              <td className="px-4 py-3 text-right font-bold">
                                {item.diferenca !== undefined ? (
                                  <div>
                                    {item.diferenca === 0 ? (
                                      <span className="text-emerald-600">0 (Exato)</span>
                                    ) : item.diferenca > 0 ? (
                                      <span className="text-blue-600">+{item.diferenca} (Sobra)</span>
                                    ) : (
                                      <span className="text-rose-600">{item.diferenca} (Falta)</span>
                                    )}
                                    {item.motivo_divergencia && (
                                      <div className="text-[10px] font-normal text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 mt-0.5 block">
                                        {item.motivo_divergencia}
                                      </div>
                                    )}
                                    {item.contado_por_nome && (
                                      <div className="text-[9px] font-mono text-slate-400 font-normal">
                                        por {item.contado_por_nome}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {!isFinalized && canCount && (
                                  <button
                                    onClick={() => handleSaveItemCount(item)}
                                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded text-[11px] font-medium"
                                  >
                                    Salvar
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Rodapé do Modal com Ações de Aprovação ou Cancelamento */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div>
                  {activeSession.status !== 'FINALIZADO' && activeSession.status !== 'CANCELADO' && canCancel && (
                    <button
                      onClick={handleCancelSession}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold hover:underline"
                    >
                      Cancelar Inventário
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveSession(null)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-white"
                  >
                    Fechar
                  </button>

                  {activeSession.status !== 'FINALIZADO' && activeSession.status !== 'CANCELADO' && canApprove && (
                    <button
                      onClick={handleApproveSession}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
                    >
                      Aprovar Inventário & Ajustar Saldos
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
