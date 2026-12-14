'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Boxes, 
  Search, 
  Barcode, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  SlidersHorizontal, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Eye, 
  Warehouse, 
  Loader2, 
  X,
  Filter,
  ArrowRight,
  History,
  MapPin,
  ShieldCheck,
  Clock,
  Globe,
  ArrowLeftRight
} from 'lucide-react';
import { ProductTimelineModal } from '@/components/estoque/ProductTimelineModal';

interface WarehouseDetail {
  balance_id: string;
  warehouse_id: string;
  warehouse_nome: string;
  warehouse_codigo: string;
  location_id: string;
  location_codigo: string;
  location_nome: string;
  quantity: number;
}

interface StockItem {
  product_id: string;
  sku: string;
  codigo_barras?: string;
  nome: string;
  categoria_id?: string;
  categoria_nome: string;
  unidade: string;
  preco_venda: number;
  custo: number;
  estoque_minimo: number;
  estoque_maximo?: number;
  estoque_total: number;
  disponivel: number;
  reservado: number;
  status_estoque: 'NORMAL' | 'ESTOQUE_BAIXO' | 'SEM_ESTOQUE';
  detalhes_armazem: WarehouseDetail[];
}

export default function EstoquePage() {
  const { hasPermission } = useAuth();
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [warehousesList, setWarehousesList] = useState<{ id: string; nome: string }[]>([]);

  // Modal de Detalhes por Depósito / Local
  const [viewingItem, setViewingItem] = useState<StockItem | null>(null);

  // Modal de Extrato / Linha do Tempo Auditável do Produto
  const [timelineProduct, setTimelineProduct] = useState<{ id: string; name: string; sku: string } | null>(null);

  const canEntry = hasPermission('STOCK_ENTRY');
  const canExit = hasPermission('STOCK_EXIT');
  const canAdjust = hasPermission('STOCK_ADJUST');
  const canTransfer = hasPermission('STOCK_TRANSFER');

  const fetchStock = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (warehouseFilter !== 'all') params.set('warehouse_id', warehouseFilter);
      if (statusFilter !== 'all') params.set('status_estoque', statusFilter);

      const res = await fetch(`/api/estoque?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStockItems(data.stock || []);
      }
    } catch {
      // Ignora erro
    } finally {
      setLoading(false);
    }
  };

  const loadWarehouses = async () => {
    try {
      const res = await fetch('/api/depositos');
      const data = await res.json();
      if (res.ok) {
        setWarehousesList(data.warehouses || []);
      }
    } catch {}
  };

  useEffect(() => {
    loadWarehouses();
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchStock();
    }, 250);
    return () => clearTimeout(handler);
  }, [search, warehouseFilter, statusFilter]);

  // Contadores rápidos dos dados recebidos
  const totalPecas = stockItems.reduce((acc, item) => acc + item.estoque_total, 0);
  const totalBaixo = stockItems.filter((i) => i.status_estoque === 'ESTOQUE_BAIXO').length;
  const totalZerado = stockItems.filter((i) => i.status_estoque === 'SEM_ESTOQUE').length;

  return (
    <AppLayout requiredPermission="STOCK_VIEW">
      <div className="space-y-6">
        {/* Header e Ações Operacionais */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Boxes className="w-7 h-7 text-blue-600" />
              Controle Geral de Estoque
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Visão em tempo real de saldos físicos, disponibilidade e parâmetros operacionais de armazenagem.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEntry && (
              <Link
                href="/estoque/entrada"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs transition-colors shadow-xs"
              >
                <ArrowDownCircle className="w-4 h-4" />
                Registrar Entrada
              </Link>
            )}
            {canExit && (
              <Link
                href="/estoque/saida"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded-lg text-xs transition-colors border border-slate-200 shadow-xs"
              >
                <ArrowUpCircle className="w-4 h-4 text-slate-500" />
                Registrar Saída
              </Link>
            )}
            {canAdjust && (
              <Link
                href="/estoque/ajustes"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded-lg text-xs transition-colors border border-slate-200 shadow-xs"
              >
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                Ajuste de Saldo
              </Link>
            )}
            {canTransfer && (
              <Link
                href="/estoque/transferencias?tab=nova"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-xs transition-colors shadow-xs"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Transferir Estoque
              </Link>
            )}
          </div>
        </div>

        {/* Cards Resumo */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Volume Físico Total</span>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {totalPecas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-slate-500">unidades</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Estoque Baixo (Reposição)</span>
              <p className="text-2xl font-extrabold text-amber-900 mt-1">
                {totalBaixo} <span className="text-xs font-normal text-amber-700">produtos</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-rose-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-rose-600 uppercase tracking-wider">Itens Zerados (Sem Saldo)</span>
              <p className="text-2xl font-extrabold text-rose-900 mt-1">
                {totalZerado} <span className="text-xs font-normal text-rose-700">produtos</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <X className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filtros e Busca Rápida (Escanear Código de Barras / SKU / Nome) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Input com foco em leitor de código de barras */}
            <div className="relative md:col-span-6">
              <Barcode className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Escanear Código de Barras ou digitar SKU / Nome..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>

            {/* Filtro por Depósito */}
            <div className="md:col-span-3">
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 bg-white"
              >
                <option value="all">Todos os Depósitos</option>
                {warehousesList.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtro por Status de Estoque */}
            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-slate-300 rounded-lg text-sm px-3 py-2 text-slate-700 bg-white"
              >
                <option value="all">Status: Todos</option>
                <option value="NORMAL">Estoque Normal</option>
                <option value="ESTOQUE_BAIXO">Estoque Baixo</option>
                <option value="SEM_ESTOQUE">Sem Estoque</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Estoque */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando dados de estoque...</p>
            </div>
          ) : stockItems.length === 0 ? (
            <div className="p-12 text-center max-w-md mx-auto">
              <Boxes className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">Nenhum registro de estoque encontrado</h3>
              <p className="text-sm text-slate-500 mt-1 mb-4">
                Cadastre seus produtos e registre entradas de mercadoria para visualizar os saldos operacionais.
              </p>
              {canEntry && (
                <Link
                  href="/estoque/entrada"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
                >
                  <ArrowDownCircle className="w-4 h-4" />
                  Registrar Primeira Entrada
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Produto & Código</th>
                    <th className="px-6 py-3">Categoria</th>
                    <th className="px-6 py-3 text-center">Unidade</th>
                    <th className="px-6 py-3 text-right">Saldo Físico</th>
                    <th className="px-6 py-3 text-right">Disponível</th>
                    <th className="px-6 py-3 text-right">Est. Mínimo</th>
                    <th className="px-6 py-3 text-center">Status Operacional</th>
                    <th className="px-6 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stockItems.map((item) => (
                    <tr key={item.product_id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{item.nome}</div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                          <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200">
                            {item.sku}
                          </span>
                          {item.codigo_barras && (
                            <span className="flex items-center gap-0.5 text-slate-500 font-mono">
                              <Barcode className="w-3 h-3 text-slate-400" />
                              {item.codigo_barras}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {item.categoria_nome}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                          {item.unidade}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-extrabold text-slate-900 text-base">
                          {item.estoque_total.toLocaleString('pt-BR')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-emerald-600">
                          {item.disponivel.toLocaleString('pt-BR')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-xs text-slate-500">
                        {item.estoque_minimo}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {item.status_estoque === 'SEM_ESTOQUE' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            SEM ESTOQUE
                          </span>
                        ) : item.status_estoque === 'ESTOQUE_BAIXO' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            ESTOQUE BAIXO
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            NORMAL
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/estoque/localizacao?search=${encodeURIComponent(item.sku)}`}
                            title="Onde Está o Estoque? (Rastreamento por galpão, veículo e separação)"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Onde Está?</span>
                          </Link>
                          <button
                            onClick={() => setTimelineProduct({ id: item.product_id, name: item.nome, sku: item.sku })}
                            title="Ver Extrato e Linha do Tempo Auditável"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors"
                          >
                            <History className="w-3.5 h-3.5 text-amber-600" />
                            <span>Extrato</span>
                          </button>
                          {canTransfer && (
                            <Link
                              href={`/estoque/transferencias?product_id=${item.product_id}&tab=nova`}
                              title="Transferir unidades entre depósitos ou locais"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
                              <span>Transferir</span>
                            </Link>
                          )}
                          <button
                            onClick={() => setViewingItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Warehouse className="w-3.5 h-3.5" />
                            <span>Ver Depósitos</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal de Detalhamento por Depósito e Localização Física */}
        {viewingItem && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="font-semibold text-slate-900">{viewingItem.nome}</h3>
                  <span className="text-xs font-mono text-slate-500">SKU: {viewingItem.sku}</span>
                </div>
                <button
                  onClick={() => setViewingItem(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50/70 border border-blue-200 rounded-lg">
                  <span className="text-xs font-semibold text-blue-800">Saldo Consolidado Total:</span>
                  <span className="text-lg font-bold text-blue-900">
                    {viewingItem.estoque_total} {viewingItem.unidade}
                  </span>
                </div>

                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Distribuição por Depósitos & Endereçamento Físico
                </h4>

                {viewingItem.detalhes_armazem.length === 0 ? (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs text-slate-500">
                    Este item não possui saldo positivo em nenhuma localização física.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {viewingItem.detalhes_armazem.map((d) => (
                      <div
                        key={d.balance_id}
                        className="p-3 border border-slate-200 rounded-lg flex items-center justify-between hover:bg-slate-50 transition-colors"
                      >
                        <div>
                          <div className="font-medium text-slate-900 text-xs flex items-center gap-1.5">
                            <Warehouse className="w-3.5 h-3.5 text-blue-600" />
                            {d.warehouse_nome} ({d.warehouse_codigo})
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Localização: <strong className="font-mono text-slate-700">{d.location_codigo}</strong>{' '}
                            {d.location_nome !== d.location_codigo && `(${d.location_nome})`}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-900 text-sm">
                            {d.quantity} {viewingItem.unidade}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div className="flex gap-2">
                  {canEntry && (
                    <Link
                      href={`/estoque/entrada?product_id=${viewingItem.product_id}`}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium"
                    >
                      + Entrada
                    </Link>
                  )}
                  {canExit && viewingItem.estoque_total > 0 && (
                    <Link
                      href={`/estoque/saida?product_id=${viewingItem.product_id}`}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-medium"
                    >
                      - Saída
                    </Link>
                  )}
                  {canTransfer && viewingItem.estoque_total > 0 && (
                    <Link
                      href={`/estoque/transferencias?product_id=${viewingItem.product_id}&tab=nova`}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium inline-flex items-center gap-1"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Transferir
                    </Link>
                  )}
                  <Link
                    href={`/estoque/localizacao?search=${encodeURIComponent(viewingItem.sku)}`}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium inline-flex items-center gap-1 shadow-xs"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Raio-X de Locais
                  </Link>
                  <button
                    onClick={() => {
                      const item = viewingItem;
                      setViewingItem(null);
                      setTimelineProduct({ id: item.product_id, name: item.nome, sku: item.sku });
                    }}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs font-medium inline-flex items-center gap-1"
                  >
                    <History className="w-3.5 h-3.5" />
                    Extrato Auditável
                  </button>
                </div>
                <button
                  onClick={() => setViewingItem(null)}
                  className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-medium"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Extrato / Linha do Tempo Auditável do Produto */}
        {timelineProduct && (
          <ProductTimelineModal
            productId={timelineProduct.id}
            onClose={() => setTimelineProduct(null)}
          />
        )}
      </div>
    </AppLayout>
  );
}
