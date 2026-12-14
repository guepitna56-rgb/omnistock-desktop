'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  FileSpreadsheet, 
  ArrowLeft, 
  Truck, 
  User, 
  Weight, 
  DollarSign, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  Route, 
  AlertCircle,
  Building2,
  Trash2
} from 'lucide-react';

function RomaneioDetailContent() {
  const params = useParams();
  const router = useRouter();
  const manifestId = params?.id as string;

  const [manifest, setManifest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchManifest = async () => {
    if (!manifestId) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/romaneios/${manifestId}`);
      if (res.ok) {
        setManifest(await res.json());
      } else {
        router.push('/romaneios');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManifest();
  }, [manifestId]);

  const handleCloseManifest = async () => {
    if (!confirm('Deseja fechar este romaneio para iniciar a roteirização?')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/romaneios/${manifestId}/fechar`, { method: 'POST' });
      if (res.ok) {
        fetchManifest();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao fechar romaneio');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelManifest = async () => {
    if (!confirm('Tem certeza que deseja cancelar este romaneio? Os pedidos voltarão a ficar disponíveis para logística.')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/romaneios/${manifestId}/cancelar`, { method: 'POST' });
      if (res.ok) {
        fetchManifest();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao cancelar romaneio');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateRoute = async () => {
    if (!manifest.driver_id || !manifest.vehicle_id) {
      alert('É necessário definir motorista e veículo no romaneio antes de gerar a rota.');
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch('/api/rotas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manifest_id: manifestId }),
      });

      if (res.ok) {
        const route = await res.json();
        router.push(`/rotas/${route.id}`);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao gerar rota');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveOrder = async (orderId: string) => {
    if (!confirm('Remover este pedido do romaneio?')) return;
    try {
      const res = await fetch(`/api/romaneios/${manifestId}/pedidos?order_id=${orderId}`, {
        method: 'DELETE',
      });
      if (res.ok) fetchManifest();
      else {
        const err = await res.json();
        alert(err.error || 'Erro ao remover pedido');
      }
    } catch {
      alert('Erro ao remover');
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="MANIFESTS_VIEW">
        <div className="flex justify-center items-center py-20">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  if (!manifest) return null;

  return (
    <AppLayout requiredPermission="MANIFESTS_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/romaneios"
              className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900 font-mono">
                  {manifest.manifest_number}
                </h1>
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    manifest.status === 'RASCUNHO'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : manifest.status === 'FECHADO'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : manifest.status === 'EM_ROTA'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                      : manifest.status === 'CONCLUIDO'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {manifest.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Criado em: {new Date(manifest.created_at).toLocaleString('pt-BR')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {manifest.status === 'RASCUNHO' && (
              <>
                <button
                  onClick={handleCloseManifest}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-lg shadow-xs transition flex items-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Fechar Romaneio
                </button>
                <button
                  onClick={handleCancelManifest}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-medium text-sm rounded-lg shadow-xs transition disabled:opacity-50"
                >
                  Cancelar Romaneio
                </button>
              </>
            )}

            {manifest.status === 'FECHADO' && (
              <button
                onClick={handleCreateRoute}
                disabled={actionLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm rounded-lg shadow-xs transition flex items-center gap-2 disabled:opacity-50"
              >
                <Route className="w-4 h-4" />
                Gerar Rota de Entrega
              </button>
            )}
          </div>
        </div>

        {/* Detalhes e Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <p className="text-xs text-slate-500 uppercase font-semibold">Total de Pedidos</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{manifest.total_orders}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <p className="text-xs text-slate-500 uppercase font-semibold">Peso Total da Carga</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{manifest.total_weight_kg.toFixed(2)} kg</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <p className="text-xs text-slate-500 uppercase font-semibold">Valor Total da Carga</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              R$ {manifest.total_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <p className="text-xs text-slate-500 uppercase font-semibold">Recursos Alocados</p>
            <div className="text-xs text-slate-800 mt-2 space-y-1">
              <p className="truncate flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{manifest.vehicle ? `${manifest.vehicle.placa} (${manifest.vehicle.modelo})` : 'Sem veículo'}</span>
              </p>
              <p className="truncate flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{manifest.driver ? manifest.driver.nome : 'Sem motorista'}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Lista de Pedidos no Romaneio */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h2 className="font-semibold text-slate-900 text-lg border-b border-slate-100 pb-3 mb-4">
            Pedidos Inclusos no Romaneio ({manifest.orders?.length || 0})
          </h2>

          <div className="space-y-3">
            {manifest.orders?.map((item: any) => {
              const order = item.order;
              const customer = item.customer;
              const address = item.address;

              return (
                <div
                  key={item.id}
                  className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-600 text-sm">
                        {order?.order_number || item.sales_order_id}
                      </span>
                      <span className="text-xs text-slate-500">
                        • Remessa: {item.shipment?.shipment_number || 'EXP'}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-800 text-sm">{customer?.name || 'Cliente'}</p>
                    {address && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {address.street}, {address.number} - {address.neighborhood}, {address.city}/{address.state}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 border-t sm:border-t-0 border-slate-200 pt-3 sm:pt-0">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Valor</p>
                      <p className="font-bold text-emerald-700 text-sm">
                        R$ {order?.total?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                      </p>
                    </div>

                    {manifest.status === 'RASCUNHO' && (
                      <button
                        onClick={() => handleRemoveOrder(item.sales_order_id)}
                        className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition"
                        title="Remover do romaneio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default function RomaneioDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <RomaneioDetailContent />
    </Suspense>
  );
}
