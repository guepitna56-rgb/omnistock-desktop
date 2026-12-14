'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { Driver, Vehicle, Carrier } from '@/lib/db/types';
import { 
  FileSpreadsheet, 
  ArrowLeft, 
  Check, 
  AlertTriangle, 
  Truck, 
  User, 
  Weight, 
  DollarSign, 
  Building2,
  Calendar,
  MapPin,
  CheckCircle2
} from 'lucide-react';

interface EligibleOrder {
  id: string;
  order_number: string;
  total: number;
  customer?: { id: string; name: string; document_number?: string };
  address?: { city: string; state: string; neighborhood: string; street: string; number: string };
  shipment?: { id: string; shipment_number: string; total_weight_kg?: number; packages_count?: number };
}

export default function NovoRomaneioPage() {
  const router = useRouter();
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrder[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedCarrierId, setSelectedCarrierId] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [ordersRes, driversRes, vehiclesRes, carriersRes] = await Promise.all([
          fetch('/api/logistica/pedidos-elegiveis'),
          fetch('/api/motoristas?status=DISPONIVEL'),
          fetch('/api/veiculos?status=DISPONIVEL'),
          fetch('/api/transportadoras?status=ATIVO'),
        ]);

        if (ordersRes.ok) setEligibleOrders(await ordersRes.json());
        if (driversRes.ok) setDrivers(await driversRes.json());
        if (vehiclesRes.ok) setVehicles(await vehiclesRes.json());
        if (carriersRes.ok) setCarriers(await carriersRes.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedOrderIds.length === eligibleOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(eligibleOrders.map((o) => o.id));
    }
  };

  const selectedOrders = eligibleOrders.filter((o) => selectedOrderIds.includes(o.id));
  const totalWeight = selectedOrders.reduce((acc, o) => acc + (o.shipment?.total_weight_kg || 1), 0);
  const totalValue = selectedOrders.reduce((acc, o) => acc + o.total, 0);

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const isOverweight = selectedVehicle && totalWeight > selectedVehicle.capacidade_peso_kg;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedOrderIds.length === 0) {
      alert('Selecione ao menos um pedido para compor o romaneio.');
      return;
    }

    if (isOverweight) {
      alert(
        `Atenção: O peso total da carga (${totalWeight.toFixed(2)} kg) excede a capacidade do veículo selecionado (${selectedVehicle?.capacidade_peso_kg} kg). Escolha outro veículo ou reduza os pedidos.`
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/romaneios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_ids: selectedOrderIds,
          driver_id: selectedDriverId || undefined,
          vehicle_id: selectedVehicleId || undefined,
          carrier_id: selectedCarrierId || undefined,
          notes: notes.trim(),
        }),
      });

      if (res.ok) {
        const manifest = await res.json();
        router.push(`/romaneios/${manifest.id}`);
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao criar romaneio');
      }
    } catch {
      alert('Erro de conexão ao salvar romaneio');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout requiredPermission="MANIFESTS_CREATE">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/romaneios"
              className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-7 h-7 text-blue-600" />
                Montagem de Romaneio
              </h1>
              <p className="text-sm text-slate-500">
                Selecione os pedidos expedidos e aloque os recursos de transporte
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1 & 2: Seleção de Pedidos Expedidos */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <h2 className="font-semibold text-slate-900 text-lg">Pedidos Expedidos Elegíveis</h2>
                    <p className="text-xs text-slate-500">
                      Pedidos finalizados na Fase 5 com saída física confirmada
                    </p>
                  </div>
                  {eligibleOrders.length > 0 && (
                    <button
                      type="button"
                      onClick={selectAll}
                      className="text-xs text-blue-600 hover:text-blue-700 font-semibold px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 transition"
                    >
                      {selectedOrderIds.length === eligibleOrders.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                    </button>
                  )}
                </div>

                {eligibleOrders.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Truck className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                    <p className="font-medium text-slate-700">Nenhum pedido expedido aguardando logística no momento.</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Complete a conferência e expedição de pedidos no armazém para que apareçam aqui.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {eligibleOrders.map((order) => {
                      const isSelected = selectedOrderIds.includes(order.id);
                      const weight = order.shipment?.total_weight_kg || 1;

                      return (
                        <div
                          key={order.id}
                          onClick={() => toggleSelectOrder(order.id)}
                          className={`p-4 rounded-xl border transition cursor-pointer flex items-start gap-4 ${
                            isSelected
                              ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-400/30'
                              : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="w-5 h-5 mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500 pointer-events-none"
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-sm text-blue-600">
                                {order.order_number}
                              </span>
                              <span className="font-bold text-emerald-700 text-sm">
                                R$ {order.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                            </div>

                            <p className="text-sm font-semibold text-slate-800 mt-0.5 truncate">
                              {order.customer?.name || 'Cliente'}
                            </p>

                            {order.address && (
                              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  {order.address.neighborhood}, {order.address.city} - {order.address.state}
                                </span>
                              </div>
                            )}

                            <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 border-t border-slate-200/60 pt-2">
                              {order.shipment && (
                                <span>Remessa: {order.shipment.shipment_number}</span>
                              )}
                              <span className="font-semibold text-slate-700">
                                Peso: {weight.toLocaleString('pt-BR')} kg
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 3: Recursos e Sumário de Carga */}
            <div className="space-y-4">
              {/* Sumário */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
                <h3 className="font-semibold text-slate-900 text-base border-b border-slate-100 pb-3">
                  Resumo da Carga
                </h3>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Pedidos selecionados:</span>
                    <span className="font-bold text-slate-900">{selectedOrderIds.length}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Peso Total Estimado:</span>
                    <span className="font-bold text-slate-900">{totalWeight.toFixed(2)} kg</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Valor Total dos Pedidos:</span>
                    <span className="font-bold text-emerald-700">
                      R$ {totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {selectedVehicle && (
                    <div className="border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">Capacidade do Veículo:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedVehicle.capacidade_peso_kg.toLocaleString('pt-BR')} kg
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            isOverweight ? 'bg-rose-500' : 'bg-blue-600'
                          }`}
                          style={{
                            width: `${Math.min(100, (totalWeight / selectedVehicle.capacidade_peso_kg) * 100)}%`,
                          }}
                        />
                      </div>
                      {isOverweight && (
                        <div className="flex items-center gap-1.5 text-rose-600 text-xs mt-2 font-semibold">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Capacidade máxima de peso excedida!</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Atribuição de Transporte */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
                <h3 className="font-semibold text-slate-900 text-base border-b border-slate-100 pb-3">
                  Alocação de Transporte
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Veículo da Entrega
                  </label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  >
                    <option value="">Selecione o veículo...</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.placa} - {v.modelo} (Cap: {v.capacidade_peso_kg} kg)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Motorista Responsável
                  </label>
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  >
                    <option value="">Selecione o motorista...</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nome} (CNH: {d.cnh})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transportadora Terceirizada (Opcional)
                  </label>
                  <select
                    value={selectedCarrierId}
                    onChange={(e) => setSelectedCarrierId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  >
                    <option value="">Frota Própria</option>
                    {carriers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.razao_social}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Observações do Romaneio
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Instruções de carregamento, trajeto ou conferência..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedOrderIds.length === 0 || isOverweight}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-lg shadow-xs transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? 'Gerando Romaneio...' : 'Gerar Romaneio de Carga'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
