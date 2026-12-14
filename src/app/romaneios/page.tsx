'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { DeliveryManifest, DeliveryManifestStatus } from '@/lib/db/types';
import { 
  FileSpreadsheet, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Weight, 
  DollarSign, 
  Truck, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

export default function RomaneiosPage() {
  const [manifests, setManifests] = useState<DeliveryManifest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');
  const [search, setSearch] = useState('');

  const fetchManifests = async () => {
    try {
      setLoading(true);
      const url = statusFilter !== 'TODOS' 
        ? `/api/romaneios?status=${statusFilter}` 
        : '/api/romaneios';
      const res = await fetch(url);
      if (res.ok) {
        setManifests(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManifests();
  }, [statusFilter]);

  const filteredManifests = manifests.filter((m) => {
    const term = search.toLowerCase();
    return (
      m.manifest_number.toLowerCase().includes(term) ||
      (m.notes && m.notes.toLowerCase().includes(term))
    );
  });

  return (
    <AppLayout requiredPermission="MANIFESTS_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-7 h-7 text-[#FF5F15]" />
              Romaneios de Carga & Expedição
            </h1>
            <p className="text-sm text-slate-500">
              Agrupamento de pedidos expedidos em manifestos de entrega e planejamento de viagens
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchManifests}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
              title="Atualizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/romaneios/novo"
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              Montar Romaneio
            </Link>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar pelo número do romaneio (ex: ROM-000001)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15] text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 text-sm focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            >
              <option value="TODOS">Todos os Status</option>
              <option value="RASCUNHO">Rascunho</option>
              <option value="FECHADO">Fechado</option>
              <option value="EM_ROTA">Em Rota</option>
              <option value="CONCLUIDO">Concluído</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>
        </div>

        {/* Listagem */}
        {loading ? (
          <div className="flex justify-center items-center py-12 text-slate-500">
            <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredManifests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
            <FileSpreadsheet className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">Nenhum romaneio encontrado</h3>
            <p className="text-sm text-slate-500 mt-1 mb-4">
              {search || statusFilter !== 'TODOS'
                ? 'Nenhum romaneio corresponde aos filtros aplicados.'
                : 'Não há romaneios criados. Monte o primeiro romaneio com os pedidos expedidos.'}
            </p>
            <Link
              href="/romaneios/novo"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white font-bold rounded-lg text-sm transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Montar Novo Romaneio
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredManifests.map((manifest) => (
              <div
                key={manifest.id}
                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="font-mono font-bold text-lg text-blue-600">
                        {manifest.manifest_number}
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Criado em: {new Date(manifest.created_at).toLocaleDateString('pt-BR')} às{' '}
                        {new Date(manifest.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                        manifest.status === 'RASCUNHO'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : manifest.status === 'FECHADO'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : manifest.status === 'EM_ROTA'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                          : manifest.status === 'CONCLUIDO'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {manifest.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 my-3 text-center">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Pedidos</p>
                      <p className="text-sm font-bold text-slate-900">{manifest.total_orders}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Peso Total</p>
                      <p className="text-sm font-bold text-slate-900">
                        {manifest.total_weight_kg.toLocaleString('pt-BR')} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">Valor Carga</p>
                      <p className="text-sm font-bold text-emerald-700 font-mono">
                        R$ {manifest.total_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {manifest.notes && (
                    <p className="text-xs text-slate-500 italic line-clamp-2 mb-2">
                      &ldquo;{manifest.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 mt-2 flex items-center justify-end">
                  <Link
                    href={`/romaneios/${manifest.id}`}
                    className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition"
                  >
                    Ver detalhes e roteirizar
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
