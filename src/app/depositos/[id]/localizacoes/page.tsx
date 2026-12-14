'use client';

import React, { useEffect, useState, useMemo, Suspense } from 'react';
import { useParams } from 'next/navigation';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Layers, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Power, 
  Warehouse, 
  ChevronLeft, 
  ChevronRight,
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  X,
  Tag,
  Printer,
  Sparkles,
  Boxes,
  QrCode,
  LayoutGrid,
  ListFilter,
  Eye,
  SlidersHorizontal
} from 'lucide-react';
import { LocationType } from '@/lib/db/types';
import { BatchLocationModal } from '@/components/wms/BatchLocationModal';
import { PrintLocationLabelsModal } from '@/components/wms/PrintLocationLabelsModal';
import { calculateCheckDigit, parseLocationComponents } from '@/lib/wms/locationUtils';

interface LocationItem {
  id: string;
  codigo: string;
  nome: string;
  tipo: LocationType;
  descricao?: string;
  status: 'ATIVO' | 'INATIVO';
  created_at: string;
}

interface WarehouseDetail {
  id: string;
  nome: string;
  codigo: string;
  status: string;
}

const LOCATION_TYPE_LABELS: Record<LocationType, { label: string; color: string; short: string }> = {
  armazenagem: { label: 'Estoque Alto (Reserva)', color: 'bg-blue-50 text-blue-700 border-blue-200', short: 'Estoque Alto' },
  recebimento: { label: 'Área de Recebimento', color: 'bg-amber-50 text-amber-700 border-amber-200', short: 'Recebimento' },
  separacao: { label: 'Fácil Acesso (Chão)', color: 'bg-purple-50 text-purple-700 border-purple-200', short: 'Fácil Acesso' },
  expedicao: { label: 'Doca de Expedição', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', short: 'Expedição' },
  quarentena: { label: 'Quarentena / Análise', color: 'bg-orange-50 text-orange-700 border-orange-200', short: 'Quarentena' },
  avaria: { label: 'Área de Avaria', color: 'bg-rose-50 text-rose-700 border-rose-200', short: 'Avaria' },
};

function LocalizacoesContent() {
  const routeParams = useParams();
  const warehouseId = (routeParams?.id as string) || '';

  const { hasPermission } = useAuth();
  const [warehouse, setWarehouse] = useState<WarehouseDetail | null>(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros e Navegação Horizontal
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [selectedRua, setSelectedRua] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'tabela' | 'mapa'>('tabela');

  // Paginação Inteligente (evita scroll vertical infinito)
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(15);

  // Modais WMS em Lote e Etiquetas
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Modal Individual
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationItem | null>(null);
  const [formCodigo, setFormCodigo] = useState('');
  const [formNome, setFormNome] = useState('');
  const [formTipo, setFormTipo] = useState<LocationType>('armazenagem');
  const [formDescricao, setFormDescricao] = useState('');
  const [formStatus, setFormStatus] = useState<'ATIVO' | 'INATIVO'>('ATIVO');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canCreate = hasPermission('LOCATION_CREATE');
  const canEdit = hasPermission('LOCATION_EDIT');
  const canDisable = hasPermission('LOCATION_DISABLE');

  const fetchWarehouseAndLocations = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/depositos/${warehouseId}`);
      const data = await res.json();
      if (res.ok) {
        setWarehouse(data.warehouse);
        setLocations(data.locations || []);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao carregar localizações.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro na conexão com o servidor.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouseAndLocations();
  }, [warehouseId]);

  // Estatísticas WMS
  const stats = useMemo(() => {
    const total = locations.length;
    const picking = locations.filter((l) => l.tipo === 'separacao').length;
    const armazenagem = locations.filter((l) => l.tipo === 'armazenagem').length;
    const ativas = locations.filter((l) => l.status === 'ATIVO').length;
    return { total, picking, armazenagem, ativas };
  }, [locations]);

  // Ruas únicas disponíveis para abas horizontais
  const ruasSummary = useMemo(() => {
    const map: Record<string, number> = {};
    locations.forEach((loc) => {
      const parts = loc.codigo.split(/[-_/.]/);
      const r = parts[0] || 'Outros';
      map[r] = (map[r] || 0) + 1;
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [locations]);

  // Resetar página quando filtros mudarem
  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, selectedRua, pageSize]);

  // Filtragem
  const filtered = useMemo(() => {
    return locations.filter((loc) => {
      const parts = loc.codigo.split(/[-_/.]/);
      const locRua = parts[0] || '';
      const matchRua = selectedRua === 'all' || locRua === selectedRua;
      const matchesSearch =
        loc.codigo.toLowerCase().includes(search.toLowerCase()) ||
        loc.nome.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === 'all' ? true : loc.tipo === typeFilter;
      return matchRua && matchesSearch && matchesType;
    });
  }, [locations, selectedRua, search, typeFilter]);

  // Paginação
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedLocations = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  // Agrupamento para o Mapa Visual 2D (Grid de Estantes WMS)
  const modulesGrouped = useMemo(() => {
    const groups: Record<string, LocationItem[]> = {};
    filtered.forEach((loc) => {
      const parts = loc.codigo.split(/[-_/.]/);
      const rua = parts[0] || 'G';
      const mod = parts.length >= 2 ? parts[1] : '01';
      const modKey = `${rua}-Mód.${mod}`;
      if (!groups[modKey]) groups[modKey] = [];
      groups[modKey].push(loc);
    });

    // Ordenar níveis verticalmente (do topo ao chão)
    Object.values(groups).forEach((items) => {
      items.sort((a, b) => {
        const partsA = a.codigo.split(/[-_/.]/);
        const partsB = b.codigo.split(/[-_/.]/);
        const nivA = parseInt(partsA[2] || '0', 10);
        const nivB = parseInt(partsB[2] || '0', 10);
        if (nivB !== nivA) return nivB - nivA; // Nível mais alto em cima
        const vaoA = parseInt(partsA[3] || '0', 10);
        const vaoB = parseInt(partsB[3] || '0', 10);
        return vaoA - vaoB;
      });
    });

    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const openCreateModal = () => {
    setEditingLocation(null);
    setFormCodigo('');
    setFormNome('');
    setFormTipo('armazenagem');
    setFormDescricao('');
    setFormStatus('ATIVO');
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (loc: LocationItem) => {
    setEditingLocation(loc);
    setFormCodigo(loc.codigo);
    setFormNome(loc.nome);
    setFormTipo(loc.tipo);
    setFormDescricao(loc.descricao || '');
    setFormStatus(loc.status);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCodigo.trim()) {
      setModalError('O código da localização é obrigatório (ex: A-01-01-01).');
      return;
    }

    try {
      setModalLoading(true);
      setModalError(null);

      const url = editingLocation
        ? `/api/depositos/${warehouseId}/localizacoes/${editingLocation.id}`
        : `/api/depositos/${warehouseId}/localizacoes`;
      const method = editingLocation ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo: formCodigo.trim().toUpperCase(),
          nome: formNome.trim() || formCodigo.trim().toUpperCase(),
          tipo: formTipo,
          descricao: formDescricao.trim(),
          status: formStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || 'Não foi possível salvar a localização.');
        return;
      }

      setIsModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingLocation ? 'Localização atualizada com sucesso!' : 'Localização cadastrada com sucesso!',
      });
      fetchWarehouseAndLocations();
    } catch {
      setModalError('Erro de conexão ao salvar.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleStatus = async (loc: LocationItem) => {
    try {
      const nextStatus = loc.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
      const res = await fetch(`/api/depositos/${warehouseId}/localizacoes/${loc.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          message: `Localização ${nextStatus === 'ATIVO' ? 'ativada' : 'desativada'} com sucesso!`,
        });
        fetchWarehouseAndLocations();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao alterar status.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  const handleDelete = async (loc: LocationItem) => {
    if (!confirm(`Deseja realmente excluir a localização "${loc.codigo}"? Se houver histórico ou saldo, a exclusão será bloqueada.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/depositos/${warehouseId}/localizacoes/${loc.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: 'Localização excluída com sucesso!' });
        fetchWarehouseAndLocations();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Erro ao excluir localização.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Erro ao conectar ao servidor.' });
    }
  };

  return (
    <AppLayout requiredPermission="LOCATION_VIEW">
      <div className="space-y-5">
        {/* Breadcrumb e Header */}
        <div>
          <Link
            href="/depositos"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Voltar para Lista de Depósitos</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <Layers className="w-7 h-7 text-blue-600" />
                  Estrutura Física: {warehouse?.nome || 'Carregando...'}
                </h1>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                  {warehouse?.codigo}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Endereçamento operacional segmentado por Ruas, Módulos e Níveis com QR Code e zero rolagem vertical excessiva.
              </p>
            </div>

            {/* Ações Rápidas WMS */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Botão Central de Impressão de Etiquetas */}
              <button
                onClick={() => setIsPrintModalOpen(true)}
                disabled={locations.length === 0}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-xl text-sm border border-slate-300 shadow-xs transition-all disabled:opacity-50"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Imprimir Etiquetas (QR Code)</span>
              </button>

              {/* Botão Assistente WMS em Lote */}
              {canCreate && (
                <button
                  onClick={() => setIsBatchModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white font-semibold rounded-xl text-sm shadow-sm transition-all"
                >
                  <Sparkles className="w-4 h-4 text-blue-200" />
                  <span>Criar Várias Prateleiras</span>
                </button>
              )}

              {/* Botão Cadastro Manual Individual */}
              {canCreate && (
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nova Posição</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-3.5 rounded-xl flex items-center justify-between text-sm ${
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

        {/* Cards de Métricas Compactos */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total de Posições</span>
              <Boxes className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1.5">{stats.total}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Endereços no galpão</p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-700 uppercase tracking-wider">Fácil Acesso (Chão)</span>
              <span className="w-2 h-2 rounded-full bg-purple-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-purple-900 mt-1.5">{stats.picking}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Nível 01 • Pega direto na mão</p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Estoque Alto (Reserva)</span>
              <span className="w-2 h-2 rounded-full bg-blue-500" />
            </div>
            <div className="text-2xl font-bold font-mono text-blue-900 mt-1.5">{stats.armazenagem}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Níveis 02+ • Estoque alto / escada</p>
          </div>

          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Posições Ativas</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-900 mt-1.5">{stats.ativas}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Disponíveis para estoque</p>
          </div>
        </div>

        {/* NAVEGAÇÃO HORIZONTAL: ABAS POR RUA / CORREDOR */}
        {ruasSummary.length > 0 && (
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3 overflow-hidden">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 shrink-0">
                Corredores:
              </span>
              <button
                type="button"
                onClick={() => setSelectedRua('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all ${
                  selectedRua === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todas as Ruas ({locations.length})
              </button>
              {ruasSummary.map(([rua, count]) => (
                <button
                  key={rua}
                  type="button"
                  onClick={() => setSelectedRua(rua)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all flex items-center gap-1.5 ${
                    selectedRua === rua
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>Rua {rua}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      selectedRua === rua ? 'bg-blue-800 text-blue-200' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {/* Alternador de Visualização: Tabela Paginada vs. Mapa de Galpão 2D */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('tabela')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
                  viewMode === 'tabela'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Visualização em Lista Paginada (Sem scroll infinito)"
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>Lista Paginada</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('mapa')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
                  viewMode === 'mapa'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Visualização em Mapa de Estantes 2D (Estrutura física horizontal)"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
                <span>Mapa de Estantes 2D</span>
              </button>
            </div>
          </div>
        )}

        {/* Barra de Filtros e Busca Rápida */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por código (ex: A-01-02-01) ou nome..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tipo:</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-slate-300 rounded-lg text-xs px-2.5 py-1.5 text-slate-700 bg-white"
            >
              <option value="all">Todos os Tipos ({filtered.length})</option>
              {Object.entries(LOCATION_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ÁREA DE DADOS COM ROLAGEM CONTROLADA */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando mapa de localizações...</p>
            </div>
          ) : locations.length === 0 ? (
            <div className="p-12 text-center max-w-lg mx-auto">
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-blue-600 shadow-inner">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Nenhum endereço físico cadastrado neste depósito</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">
                Defina a estrutura de estantes e prateleiras deste galpão para habilitar o rastreamento por QR Code e rotas de separação otimizadas.
              </p>
              {canCreate && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => setIsBatchModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-md"
                  >
                    <Sparkles className="w-4 h-4 text-blue-200" />
                    Criar Várias Prateleiras de uma Vez
                  </button>
                  <button
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl text-sm transition-colors hover:bg-slate-50"
                  >
                    <Plus className="w-4 h-4" />
                    Cadastrar Manualmente
                  </button>
                </div>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center">
              <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Nenhuma localização encontrada com os filtros aplicados.</p>
              <button
                onClick={() => { setSearch(''); setTypeFilter('all'); setSelectedRua('all'); }}
                className="mt-2 text-sm text-blue-600 hover:underline font-semibold"
              >
                Limpar todos os filtros
              </button>
            </div>
          ) : viewMode === 'tabela' ? (
            // MODO 1: TABELA PAGINADA COM SCROLL INTERNO FIXO
            <div>
              <div className="max-h-[520px] overflow-y-auto">
                <table className="w-full text-left text-sm text-slate-600 border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider shadow-2xs">
                    <tr>
                      <th className="px-5 py-3">Código do Endereço</th>
                      <th className="px-5 py-3">Nome / Descrição</th>
                      <th className="px-5 py-3">Tipo de Prateleira</th>
                      <th className="px-5 py-3 text-center">Status</th>
                      <th className="px-5 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedLocations.map((loc) => {
                      const badge = LOCATION_TYPE_LABELS[loc.tipo] || {
                        label: loc.tipo,
                        color: 'bg-slate-100 text-slate-700 border-slate-200',
                        short: loc.tipo,
                      };
                      const checkDigit = calculateCheckDigit(loc.codigo);

                      return (
                        <tr key={loc.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-blue-300 border border-slate-800">
                                {loc.codigo}
                              </span>
                              <span
                                title="Código de Checagem (CHK)"
                                className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200"
                              >
                                CHK {checkDigit}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-medium text-slate-900 text-xs">{loc.nome}</div>
                            {loc.descricao && (
                              <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{loc.descricao}</div>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${badge.color}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                loc.status === 'ATIVO'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {loc.status === 'ATIVO' ? 'Ativa' : 'Inativa'}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setIsPrintModalOpen(true)}
                                title="Imprimir Etiquetas WMS com QR Code"
                                className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              {canEdit && (
                                <button
                                  onClick={() => openEditModal(loc)}
                                  title="Editar Localização"
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {canDisable && (
                                <>
                                  <button
                                    onClick={() => handleToggleStatus(loc)}
                                    title={loc.status === 'ATIVO' ? 'Desativar Localização' : 'Ativar Localização'}
                                    className={`p-1.5 rounded-md transition-colors ${
                                      loc.status === 'ATIVO'
                                        ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                        : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                    }`}
                                  >
                                    <Power className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(loc)}
                                    title="Excluir Localização"
                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* BARRA DE PAGINAÇÃO COMPACTA */}
              <div className="p-3.5 bg-slate-50/75 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span>
                    Mostrando <strong className="text-slate-800">{(page - 1) * pageSize + 1}</strong> a{' '}
                    <strong className="text-slate-800">{Math.min(page * pageSize, filtered.length)}</strong> de{' '}
                    <strong className="text-slate-800">{filtered.length}</strong> posições
                  </span>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-1.5">
                    <span>Itens por página:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPage(1);
                      }}
                      className="border border-slate-300 rounded px-1.5 py-0.5 text-xs bg-white text-slate-800 font-medium"
                    >
                      <option value="10">10</option>
                      <option value="15">15</option>
                      <option value="25">25</option>
                      <option value="50">50</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-2.5 py-1 border border-slate-300 rounded-lg hover:bg-white text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Anterior</span>
                  </button>

                  <span className="px-2 font-medium">
                    Página <strong className="text-slate-900">{page}</strong> de <strong className="text-slate-900">{totalPages}</strong>
                  </span>

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="px-2.5 py-1 border border-slate-300 rounded-lg hover:bg-white text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                  >
                    <span>Próxima</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // MODO 2: MAPA VISUAL DE ESTANTES 2D (GRID HORIZONTAL DE MÓDULOS)
            <div className="p-4 max-h-[540px] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {modulesGrouped.map(([modName, items]) => (
                  <div
                    key={modName}
                    className="bg-slate-50 rounded-xl border border-slate-200 p-2.5 flex flex-col shadow-2xs hover:border-blue-400 transition-all"
                  >
                    {/* Header do Módulo da Estante */}
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
                      <span className="font-mono text-xs font-bold text-slate-800">{modName}</span>
                      <span className="text-[10px] font-mono text-slate-400">{items.length} posições</span>
                    </div>

                    {/* Prateleiras / Andares Verticais do Módulo */}
                    <div className="space-y-1.5 flex-1">
                      {items.map((loc) => {
                        const isPicking = loc.tipo === 'separacao';
                        const checkDigit = calculateCheckDigit(loc.codigo);
                        const parts = loc.codigo.split(/[-_/.]/);
                        const nivelLabel = parts[2] ? `N.${parts[2]}` : '';
                        const vaoLabel = parts[3] ? `V.${parts[3]}` : '';

                        return (
                          <div
                            key={loc.id}
                            onClick={() => openEditModal(loc)}
                            title={`${loc.nome} (Clique para editar ou ver detalhes)`}
                            className={`p-2 rounded-lg border text-left cursor-pointer transition-all hover:scale-[1.02] shadow-2xs ${
                              isPicking
                                ? 'bg-purple-50/80 border-purple-200 hover:border-purple-400'
                                : 'bg-white border-slate-200 hover:border-blue-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] font-black text-slate-900">
                                {loc.codigo}
                              </span>
                              <span className="font-mono text-[9px] font-bold px-1 rounded bg-slate-100 text-slate-600">
                                {checkDigit}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-1 text-[10px]">
                              <span
                                className={`font-semibold ${
                                  isPicking ? 'text-purple-700' : 'text-blue-700'
                                }`}
                              >
                                {isPicking ? 'Fácil Acesso (Chão)' : 'Estoque Alto (Reserva)'}
                              </span>
                              <span className="text-slate-400 font-mono">
                                {nivelLabel} {vaoLabel}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal do Assistente de Galpão WMS (Criação em Lote) */}
        <BatchLocationModal
          isOpen={isBatchModalOpen}
          onClose={() => setIsBatchModalOpen(false)}
          warehouseId={warehouseId}
          warehouseName={warehouse?.nome || ''}
          onSuccess={() => {
            setFeedback({
              type: 'success',
              message: 'Localizações geradas com sucesso na grade física do galpão!',
            });
            fetchWarehouseAndLocations();
          }}
        />

        {/* Modal da Central de Impressão de Etiquetas WMS */}
        <PrintLocationLabelsModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          warehouseName={warehouse?.nome || ''}
          warehouseCode={warehouse?.codigo || ''}
          locations={locations}
        />

        {/* Modal de Cadastro / Edição Individual */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-semibold text-slate-900">
                  {editingLocation ? 'Editar Localização Física' : 'Cadastrar Nova Localização'}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Código de Endereço <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formCodigo}
                      onChange={(e) => setFormCodigo(e.target.value)}
                      placeholder="Ex: A-03-02-01"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Ex: Rua A, Módulo 3, Nível 2, Vão 1.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Finalidade / Tipo <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formTipo}
                      onChange={(e) => setFormTipo(e.target.value as LocationType)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-2 focus:ring-blue-500"
                    >
                      {Object.entries(LOCATION_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nome Descritivo (Opcional)
                  </label>
                  <input
                    type="text"
                    value={formNome}
                    onChange={(e) => setFormNome(e.target.value)}
                    placeholder="Ex: Prateleira Superior de Sucos"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Observações / Restrições (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={formDescricao}
                    onChange={(e) => setFormDescricao(e.target.value)}
                    placeholder="Capacidade máxima, restrição de peso, temperatura..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="locationActive"
                    checked={formStatus === 'ATIVO'}
                    onChange={(e) => setFormStatus(e.target.checked ? 'ATIVO' : 'INATIVO')}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="locationActive" className="text-sm font-medium text-slate-700">
                    Localização Ativa para armazenagem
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
                    {editingLocation ? 'Salvar Alterações' : 'Criar Localização'}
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

export default function LocalizacoesPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    }>
      <LocalizacoesContent />
    </Suspense>
  );
}
