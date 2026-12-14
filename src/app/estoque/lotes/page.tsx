'use client';

import React, { useState, useEffect } from 'react';
import { 
  AppLayout 
} from '@/components/layout/AppLayout';
import { 
  Calendar, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  ShieldAlert, 
  Search, 
  Plus, 
  RefreshCw, 
  Warehouse, 
  Boxes, 
  X, 
  ArrowRight,
  Filter,
  DollarSign
} from 'lucide-react';
import { isDiscreteUnit, validateQuantityForUnit } from '@/lib/utils/quantity';

export default function LotesPage() {
  const [batches, setBatches] = useState<any[]>([]);
  const [radar, setRadar] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');

  // Modal Novo Lote
  const [modalOpen, setModalOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [newBatch, setNewBatch] = useState({
    product_id: '',
    lote: '',
    data_fabricacao: '',
    data_validade: '',
    quantidade: '',
    warehouse_id: '',
    observacoes: '',
  });
  const [savingBatch, setSavingBatch] = useState(false);

  useEffect(() => {
    loadData();
    loadAuxData();
  }, [statusFilter, search]);

  async function loadData() {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (statusFilter !== 'TODOS') q.append('status', statusFilter);
      if (search.trim()) q.append('search', search.trim());

      const [resBatches, resRadar] = await Promise.all([
        fetch(`/api/estoque/lotes?${q.toString()}`),
        fetch('/api/estoque/lotes/radar')
      ]);

      if (resBatches.ok) {
        const data = await resBatches.json();
        setBatches(data.batches || []);
      }

      if (resRadar.ok) {
        const dataRadar = await resRadar.json();
        setRadar(dataRadar);
      }
    } catch {
      // Ignora erro
    } finally {
      setLoading(false);
    }
  }

  async function loadAuxData() {
    try {
      const [resProd, resWh] = await Promise.all([
        fetch('/api/produtos?limit=500&active=true'),
        fetch('/api/depositos')
      ]);
      if (resProd.ok) {
        const pData = await resProd.json();
        setProducts(pData.products || (Array.isArray(pData) ? pData : []));
      }
      if (resWh.ok) {
        const wData = await resWh.json();
        const rawList = wData.warehouses || (Array.isArray(wData) ? wData : []);
        const activeList = rawList.filter((w: any) => w.status === 'ATIVO');
        setWarehouses(activeList.length > 0 ? activeList : rawList);
        if (activeList.length > 0 && !newBatch.warehouse_id) {
          setNewBatch(prev => ({ ...prev, warehouse_id: activeList[0].id }));
        }
      }
    } catch {}
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!newBatch.product_id || !newBatch.lote || !newBatch.data_validade || !newBatch.warehouse_id) {
      alert('Preencha os campos obrigatórios.');
      return;
    }

    const selectedProd = products.find((p) => p.id === newBatch.product_id);
    const valResult = validateQuantityForUnit(newBatch.quantidade, selectedProd?.unidade);
    if (!valResult.valid) {
      alert(valResult.error || 'Quantidade inválida para o lote.');
      return;
    }

    setSavingBatch(true);
    try {
      const res = await fetch('/api/estoque/lotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newBatch,
          quantidade: valResult.quantity,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erro ao cadastrar lote');
      }

      setModalOpen(false);
      setNewBatch({
        product_id: '',
        lote: '',
        data_fabricacao: '',
        data_validade: '',
        quantidade: '',
        warehouse_id: warehouses[0]?.id || '',
        observacoes: '',
      });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Falha ao salvar');
    } finally {
      setSavingBatch(false);
    }
  }

  async function handleUpdateBatchStatus(batchId: string, newStatus: string) {
    try {
      const res = await fetch(`/api/estoque/lotes/${batchId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        loadData();
      }
    } catch {}
  }

  return (
    <AppLayout requiredModule="estoque" requiredPermission="STOCK_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Gestão de Validades & Rastreabilidade</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Lotes de Estoque & Radar FEFO
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Priorização de expedição pelo vencimento mais próximo (First Expired, First Out) e prevenção ativa contra perdas.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setModalOpen(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Lote</span>
            </button>
          </div>
        </div>

        {/* Radar FEFO: Cards de KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-xl bg-white border border-rose-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-600">Vencidos</span>
              <ShieldAlert className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-bold text-rose-700 mt-2">
              {radar?.vencidos?.length || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Ação imediata de isolamento</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-amber-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-700">Vence em até 30 dias</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold text-amber-800 mt-2">
              {radar?.vencendo_30d?.length || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Priorizar no picking / FEFO</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-yellow-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-yellow-700">Vence em 31 a 60 dias</span>
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {radar?.vencendo_60d?.length || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Alerta prévio de giro</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-emerald-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-700">Lotes Seguros (&gt;60d)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {radar?.seguros?.length || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Validade confortável</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Capital em Risco</span>
              <DollarSign className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-bold text-rose-600 mt-2 font-mono">
              R$ {(radar?.valor_em_risco_vencimento || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Custo dos lotes &le;30d</p>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por número do lote, produto ou SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="TODOS">Todos os Status</option>
              <option value="ATIVO">Ativos</option>
              <option value="QUARENTENA">Quarentena</option>
              <option value="VENCIDO">Vencidos</option>
              <option value="ESGOTADO">Esgotados</option>
            </select>
          </div>
        </div>

        {/* Tabela de Lotes */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Lote / Identificação</th>
                  <th className="px-5 py-3.5">Produto & SKU</th>
                  <th className="px-5 py-3.5">Depósito & Posição</th>
                  <th className="px-5 py-3.5">Validade (FEFO)</th>
                  <th className="px-5 py-3.5 text-right">Saldo do Lote</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
                      <span>Carregando lotes...</span>
                    </td>
                  </tr>
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                      Nenhum lote cadastrado ou localizado com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  batches.map((batch) => {
                    const expiry = new Date(batch.data_validade);
                    const now = new Date();
                    const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
                    const isExpired = diffDays < 0;
                    const isCritical = diffDays >= 0 && diffDays <= 30;

                    return (
                      <tr key={batch.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4 font-mono font-bold text-slate-900">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200">
                            {batch.lote}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{batch.product_nome}</div>
                          <div className="text-[11px] text-slate-500 font-mono">SKU: {batch.sku}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 font-medium text-slate-700">
                            <Warehouse className="w-3.5 h-3.5 text-blue-600" />
                            <span>{batch.warehouse_nome}</span>
                          </div>
                          {batch.location_codigo && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Posição: <strong className="font-mono text-slate-700">{batch.location_codigo}</strong>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-900 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{new Date(batch.data_validade).toLocaleDateString('pt-BR')}</span>
                          </div>
                          <div className="text-[11px] mt-0.5 font-semibold">
                            {isExpired ? (
                              <span className="text-rose-600">Vencido há {Math.abs(diffDays)} dias</span>
                            ) : isCritical ? (
                              <span className="text-amber-600">Restam apenas {diffDays} dias</span>
                            ) : (
                              <span className="text-slate-500">Restam {diffDays} dias</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-mono font-bold text-sm text-slate-900">
                          {batch.quantidade_atual}
                          <span className="text-[10px] text-slate-400 block font-normal">
                            Inicial: {batch.quantidade_inicial}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            batch.status === 'ATIVO'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : batch.status === 'QUARENTENA'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : batch.status === 'VENCIDO'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {batch.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {batch.status === 'ATIVO' ? (
                              <button
                                onClick={() => handleUpdateBatchStatus(batch.id, 'QUARENTENA')}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-200 transition cursor-pointer"
                              >
                                Quarentena
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUpdateBatchStatus(batch.id, 'ATIVO')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold border border-emerald-200 transition cursor-pointer"
                              >
                                Ativar
                              </button>
                            )}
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

        {/* Modal Novo Lote */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Cadastrar Novo Lote</h3>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateBatch} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Produto *</label>
                  <select
                    value={newBatch.product_id}
                    onChange={(e) => setNewBatch({ ...newBatch, product_id: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    required
                  >
                    <option value="">Selecione o produto...</option>
                    {(Array.isArray(products) ? products : []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} (SKU: {p.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Código do Lote *</label>
                    <input
                      type="text"
                      placeholder="Ex: LOT-2026-X1"
                      value={newBatch.lote}
                      onChange={(e) => setNewBatch({ ...newBatch, lote: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-medium text-slate-700">Quantidade *</label>
                      {products.find((p) => p.id === newBatch.product_id) && (
                        <span className="text-[10px] font-bold text-blue-600 uppercase">
                          [{products.find((p) => p.id === newBatch.product_id)?.unidade || 'UN'}]
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      inputMode={isDiscreteUnit(products.find((p) => p.id === newBatch.product_id)?.unidade) ? 'numeric' : 'decimal'}
                      placeholder={
                        isDiscreteUnit(products.find((p) => p.id === newBatch.product_id)?.unidade)
                          ? 'Ex: 50 (apenas inteiro)'
                          : 'Ex: 50 ou 12,5 (até 3 decimais)'
                      }
                      value={newBatch.quantidade}
                      onChange={(e) => {
                        const val = e.target.value;
                        const isDiscrete = isDiscreteUnit(products.find((p) => p.id === newBatch.product_id)?.unidade);
                        if (isDiscrete) {
                          if (/^[0-9]*$/.test(val)) {
                            setNewBatch({ ...newBatch, quantidade: val });
                          }
                        } else {
                          if (/^[0-9.,]*$/.test(val)) {
                            setNewBatch({ ...newBatch, quantidade: val });
                          }
                        }
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                      required
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      {isDiscreteUnit(products.find((p) => p.id === newBatch.product_id)?.unidade)
                        ? 'ℹ️ Unidade discreta (UN, CX, PCT, FD) aceita apenas inteiros.'
                        : 'ℹ️ Unidade de peso/medida (KG, G, L, ML) permite até 3 decimais.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Data de Fabricação</label>
                    <input
                      type="date"
                      value={newBatch.data_fabricacao}
                      onChange={(e) => setNewBatch({ ...newBatch, data_fabricacao: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Data de Validade *</label>
                    <input
                      type="date"
                      value={newBatch.data_validade}
                      onChange={(e) => setNewBatch({ ...newBatch, data_validade: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Depósito *</label>
                  <select
                    value={newBatch.warehouse_id}
                    onChange={(e) => setNewBatch({ ...newBatch, warehouse_id: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                    required
                  >
                    {(Array.isArray(warehouses) ? warehouses : []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Observações</label>
                  <textarea
                    placeholder="Instruções de armazenagem, fornecedor, etc..."
                    value={newBatch.observacoes}
                    onChange={(e) => setNewBatch({ ...newBatch, observacoes: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 h-16 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingBatch}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    {savingBatch ? 'Salvando...' : 'Salvar Lote'}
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
