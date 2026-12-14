'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Truck, 
  Search, 
  Filter, 
  ArrowRight, 
  Package, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  MapPin, 
  Weight, 
  Play,
  CheckCircle
} from 'lucide-react';
import { ShipmentStatus, OrderPriority } from '@/lib/db/types';

interface ShipmentQueueItem {
  id: string;
  sales_order_id: string;
  shipment_number: string;
  order_number: string;
  customer_name: string;
  customer_city: string;
  customer_state: string;
  priority: OrderPriority;
  status: ShipmentStatus;
  order_status: string;
  packages_count?: number;
  total_weight_kg?: number | null;
  carrier_name?: string | null;
  tracking_code?: string | null;
  total_items: number;
  total_units: number;
  shipped_at: string | null;
  created_at: string;
}

function ShipmentQueueContent() {
  const router = useRouter();
  const [shipments, setShipments] = useState<ShipmentQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchQueue = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`/api/expedicao?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setShipments(data);
      }
    } catch (err) {
      console.error('Erro ao carregar fila de expedição:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQueue();
  };

  const handleStartShipment = async (shipmentId: string) => {
    try {
      setActionLoading(shipmentId);
      const res = await fetch(`/api/expedicao/${shipmentId}/iniciar`, { method: 'POST' });
      if (res.ok) {
        router.push(`/expedicao/${shipmentId}`);
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao iniciar expedição');
      }
    } catch {
      alert('Falha na comunicação com o servidor');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: ShipmentStatus) => {
    switch (status) {
      case 'AGUARDANDO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Pronto p/ Despacho
          </span>
        );
      case 'EM_EXPEDICAO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
            Em Preparação de Saída
          </span>
        );
      case 'EXPEDIDO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Expedido (Saída Concluída)
          </span>
        );
      case 'CANCELADO':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Cancelado
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  return (
    <AppLayout requiredPermission="SHIPPING_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-7 h-7 text-[#FF5F15]" />
              Expedição & Saída de Mercadorias (Shipping)
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Despacho final de mercadorias conferidas com baixa física imediata do estoque
            </p>
          </div>
          <button
            onClick={fetchQueue}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition border border-slate-200 self-start cursor-pointer shadow-xs"
          >
            <RefreshCw className="w-4 h-4" /> Atualizar Lista
          </button>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between shadow-xs">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por remessa, pedido, cliente ou transportadora..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            />
          </form>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Filter className="w-4 h-4" />
              <span className="font-semibold text-xs text-slate-500">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
              >
                <option value="all">Todos os Status</option>
                <option value="AGUARDANDO">Pronto p/ Despacho</option>
                <option value="EM_EXPEDICAO">Em Preparação</option>
                <option value="EXPEDIDO">Expedidos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Remessas */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-3 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando remessas de expedição...
            </div>
          ) : shipments.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Truck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-semibold text-slate-800">Nenhuma remessa na fila de expedição</p>
              <p className="text-sm text-slate-500 mt-1">
                Ao aprovar a conferência de um pedido, ele surge imediatamente como remessa pronta para expedição.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="bg-slate-50 text-slate-500 uppercase text-xs border-b border-slate-200 font-semibold tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Remessa</th>
                    <th className="px-4 py-3.5">Pedido</th>
                    <th className="px-4 py-3.5">Cliente / Destino</th>
                    <th className="px-4 py-3.5">Volumes / Peso</th>
                    <th className="px-4 py-3.5">Transportadora</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shipments.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-emerald-700 whitespace-nowrap">
                        <Link href={`/expedicao/${s.id}`} className="hover:underline">
                          {s.shipment_number}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 font-bold font-mono text-blue-600 whitespace-nowrap">
                        <Link href={`/vendas/${s.sales_order_id}`} className="hover:underline">
                          {s.order_number}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{s.customer_name}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {s.customer_city} - {s.customer_state}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{s.packages_count || 1} vol</span>
                        {s.total_weight_kg ? (
                          <span className="text-slate-400 text-xs ml-1">({s.total_weight_kg} kg)</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                        {s.carrier_name || <span className="text-slate-400 italic">A definir</span>}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {getStatusBadge(s.status)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-right">
                        {s.status === 'AGUARDANDO' ? (
                          <button
                            onClick={() => handleStartShipment(s.id)}
                            disabled={actionLoading === s.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" /> Preparar Saída
                          </button>
                        ) : (
                          <Link
                            href={`/expedicao/${s.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition border border-slate-200"
                          >
                            Detalhes <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

export default function ShipmentQueuePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ShipmentQueueContent />
    </Suspense>
  );
}
