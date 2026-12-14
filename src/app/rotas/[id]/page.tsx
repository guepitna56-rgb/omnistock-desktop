'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Route, 
  ArrowLeft, 
  Truck, 
  User, 
  MapPin, 
  ArrowUp, 
  ArrowDown, 
  CheckCircle2, 
  Clock, 
  Play, 
  Square,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';

function RotaDetailContent() {
  const params = useParams();
  const router = useRouter();
  const routeId = params?.id as string;

  const [route, setRoute] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRoute = async () => {
    if (!routeId) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/rotas/${routeId}`);
      if (res.ok) {
        setRoute(await res.json());
      } else {
        router.push('/rotas');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoute();
  }, [routeId]);

  const handleStartRoute = async () => {
    if (!confirm('Confirmar saída do veículo para entrega? A rota, motorista e veículo entrarão em status "EM ROTA".')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/rotas/${routeId}/iniciar`, { method: 'POST' });
      if (res.ok) {
        fetchRoute();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao iniciar rota');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinishRoute = async () => {
    if (!confirm('Deseja finalizar esta rota? O motorista e o veículo serão liberados como "DISPONÍVEL".')) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/rotas/${routeId}/finalizar`, { method: 'POST' });
      if (res.ok) {
        fetchRoute();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao finalizar rota');
      }
    } catch {
      alert('Erro de conexão');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMoveStop = async (index: number, direction: 'UP' | 'DOWN') => {
    if (!route?.stops) return;
    const stopsList = [...route.stops];
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= stopsList.length) return;

    // Inverter posições
    const temp = stopsList[index];
    stopsList[index] = stopsList[targetIndex];
    stopsList[targetIndex] = temp;

    const stopIds = stopsList.map((s) => s.id);

    try {
      const res = await fetch(`/api/rotas/${routeId}/reordenar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stop_ids: stopIds }),
      });
      if (res.ok) {
        fetchRoute();
      }
    } catch {
      alert('Erro ao reordenar');
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="ROUTES_VIEW">
        <div className="flex justify-center items-center py-20">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  if (!route) return null;

  return (
    <AppLayout requiredPermission="ROUTES_VIEW">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/rotas"
              className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900 font-mono">
                  Rota {route.id}
                </h1>
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    route.status === 'PLANEJADA'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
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
              <p className="text-xs text-slate-500 mt-1">
                Romaneio Base:{' '}
                <Link href={`/romaneios/${route.manifest_id}`} className="text-blue-600 hover:underline font-medium">
                  {route.manifest?.manifest_number || route.manifest_id}
                </Link>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {route.status === 'PLANEJADA' && (
              <button
                onClick={handleStartRoute}
                disabled={actionLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm rounded-lg shadow-xs transition flex items-center gap-2 disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-white" />
                Iniciar Saída para Entrega
              </button>
            )}

            {route.status === 'EM_ROTA' && (
              <button
                onClick={handleFinishRoute}
                disabled={actionLoading}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm rounded-lg shadow-xs transition flex items-center gap-2 disabled:opacity-50"
              >
                <Square className="w-4 h-4 fill-white" />
                Finalizar Rota & Liberar Recursos
              </button>
            )}
          </div>
        </div>

        {/* Recursos Alocados */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-xs">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold">Motorista Escalado</p>
              <p className="font-bold text-slate-900 text-base">{route.driver?.nome || 'Não definido'}</p>
              <p className="text-xs text-slate-500">CNH: {route.driver?.cnh} (Cat. {route.driver?.cnh_categoria})</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-xs">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold">Veículo da Rota</p>
              <p className="font-bold text-slate-900 text-base">
                {route.vehicle ? `${route.vehicle.placa} - ${route.vehicle.modelo}` : 'Não definido'}
              </p>
              <p className="text-xs text-slate-500">Capacidade: {route.vehicle?.capacidade_peso_kg} kg</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-xs">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase font-semibold">Horários da Rota</p>
              <p className="text-xs text-slate-700 mt-1">
                Saída: {route.started_at ? new Date(route.started_at).toLocaleTimeString('pt-BR') : 'Aguardando saída'}
              </p>
              <p className="text-xs text-slate-700">
                Chegada: {route.finished_at ? new Date(route.finished_at).toLocaleTimeString('pt-BR') : 'Em andamento'}
              </p>
            </div>
          </div>
        </div>

        {/* Sequenciamento de Paradas */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div>
              <h2 className="font-semibold text-slate-900 text-lg">Paradas da Rota ({route.stops?.length || 0})</h2>
              <p className="text-xs text-slate-500">
                Ordem sequencial planejada de entrega ao cliente
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {route.stops?.map((stop: any, idx: number) => {
              const delivery = stop.delivery;
              const order = delivery?.order;
              const customer = delivery?.customer;
              const address = delivery?.delivery_address_snapshot;

              return (
                <div
                  key={stop.id}
                  className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 border border-blue-200 text-sm">
                      {stop.ordem_sequencia}
                    </span>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-sm">
                          {customer?.name || 'Cliente'}
                        </span>
                        <span className="text-xs font-mono text-blue-600">
                          ({order?.order_number || 'Pedido'})
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                            stop.status === 'ENTREGUE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : stop.status === 'EM_ANDAMENTO'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                              : stop.status === 'OCORRENCIA'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {stop.status}
                        </span>
                      </div>

                      {address && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {address.street}, {address.number} - {address.neighborhood}, {address.city}/{address.state}
                          </span>
                        </div>
                      )}

                      {stop.observacoes && (
                        <p className="text-xs text-amber-700 italic">
                          Obs: {stop.observacoes}
                        </p>
                      )}
                    </div>
                  </div>

                  {route.status === 'PLANEJADA' && (
                    <div className="flex items-center gap-1 self-end sm:self-center">
                      <button
                        onClick={() => handleMoveStop(idx, 'UP')}
                        disabled={idx === 0}
                        className="p-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-lg shadow-xs transition disabled:opacity-30"
                        title="Subir ordem"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleMoveStop(idx, 'DOWN')}
                        disabled={idx === (route.stops?.length || 0) - 1}
                        className="p-1.5 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-lg shadow-xs transition disabled:opacity-30"
                        title="Descer ordem"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default function RotaDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <RotaDetailContent />
    </Suspense>
  );
}
