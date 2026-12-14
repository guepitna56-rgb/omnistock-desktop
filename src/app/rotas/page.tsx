'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { DeliveryRoute, DeliveryRouteStatus } from '@/lib/db/types';
import { 
  Truck, 
  Search, 
  Filter, 
  Calendar, 
  MapPin, 
  User, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  RefreshCw,
  Route
} from 'lucide-react';

export default function RotasPage() {
  const [routes, setRoutes] = useState<DeliveryRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');
  const [search, setSearch] = useState('');

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const url = statusFilter !== 'TODOS' 
        ? `/api/rotas?status=${statusFilter}` 
        : '/api/rotas';
      const res = await fetch(url);
      if (res.ok) {
        setRoutes(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, [statusFilter]);

  const filteredRoutes = routes.filter((r) => {
    return (
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      (r.notes && r.notes.toLowerCase().includes(search.toLowerCase()))
    );
  });

  return (
    <AppLayout requiredPermission="ROUTES_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Route className="w-7 h-7 text-[#FF5F15]" />
              Rotas de Entrega
            </h1>
            <p className="text-sm text-slate-500">
              Planejamento e acompanhamento das rotas e saídas de entregas em tempo real
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchRoutes}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
              title="Atualizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/romaneios"
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold rounded-xl shadow-xs transition text-sm cursor-pointer"
            >
              Gerar Rota via Romaneio
            </Link>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar pelo identificador da rota..."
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
              <option value="PLANEJADA">Planejada</option>
              <option value="EM_ROTA">Em Trânsito / Em Rota</option>
              <option value="CONCLUIDA">Concluída</option>
              <option value="CANCELADA">Cancelada</option>
            </select>
          </div>
        </div>

        {/* Listagem */}
        {loading ? (
          <div className="flex justify-center items-center py-12 text-slate-500">
            <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredRoutes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-xs">
            <Route className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-800">Nenhuma rota de entrega encontrada</h3>
            <p className="text-sm text-slate-500 mt-1">
              As rotas são geradas diretamente a partir de romaneios fechados.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="font-mono font-bold text-sm text-blue-600">
                        {route.id}
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5 font-medium">
                        {route.sequencia_total} parada(s) planejada(s)
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                        route.status === 'PLANEJADA'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : route.status === 'EM_ROTA'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                          : route.status === 'CONCLUIDA'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {route.status === 'EM_ROTA' ? 'EM TRÂNSITO' : route.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 my-3">
                    <p className="text-slate-500">
                      Romaneio: <span className="font-mono font-semibold text-slate-900">{route.manifest_id}</span>
                    </p>
                    {route.started_at && (
                      <p className="text-slate-500">
                        Saída: <span className="text-slate-900 font-semibold">{new Date(route.started_at).toLocaleString('pt-BR')}</span>
                      </p>
                    )}
                    {route.finished_at && (
                      <p className="text-slate-500">
                        Chegada: <span className="text-slate-900 font-semibold">{new Date(route.finished_at).toLocaleString('pt-BR')}</span>
                      </p>
                    )}
                  </div>

                  {route.notes && (
                    <p className="text-xs text-slate-500 italic line-clamp-2 mb-2">
                      &ldquo;{route.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 mt-2 flex items-center justify-end">
                  <Link
                    href={`/rotas/${route.id}`}
                    className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition"
                  >
                    Gerenciar paradas e saída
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
