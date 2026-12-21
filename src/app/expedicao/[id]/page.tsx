'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ArrowLeft, 
  Truck, 
  CheckCircle2, 
  AlertCircle, 
  Package, 
  MapPin, 
  Weight, 
  Barcode, 
  Clock, 
  RefreshCw,
  Building2,
  Check,
  ShieldCheck
} from 'lucide-react';
import { ShipmentStatus } from '@/lib/db/types';

interface ShipmentDetail {
  id: string;
  sales_order_id: string;
  shipment_number: string;
  status: ShipmentStatus;
  packages_count?: number;
  total_weight_kg?: number | null;
  carrier_name?: string | null;
  tracking_code?: string | null;
  shipped_at: string | null;
  order: {
    id: string;
    order_number: string;
    status: string;
    order_date: string;
    total: number;
    warehouse_nome: string;
    delivery_address: {
      recipient_name?: string;
      street: string;
      number: string;
      complement?: string;
      neighborhood: string;
      city: string;
      state: string;
      zip_code: string;
    } | null;
  } | null;
  customer: {
    id: string;
    name: string;
    document: string;
    phone?: string;
  } | null;
  items: Array<{
    id: string;
    product_id: string;
    product_nome: string;
    product_sku: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
  }>;
  reservations_count: number;
}

function ShipmentDetailContent() {
  const params = useParams();
  const router = useRouter();
  const shipmentId = params.id as string;

  const [shipment, setShipment] = useState<ShipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [carrierName, setCarrierName] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [packagesCount, setPackagesCount] = useState('1');
  const [totalWeight, setTotalWeight] = useState('');
  const [notes, setNotes] = useState('');

  const fetchShipment = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/expedicao/${shipmentId}`);
      if (res.ok) {
        const data = await res.json();
        setShipment(data);
        if (data.carrier_name) setCarrierName(data.carrier_name);
        if (data.tracking_code) setTrackingCode(data.tracking_code);
        if (data.packages_count) setPackagesCount(String(data.packages_count));
        if (data.total_weight_kg) setTotalWeight(String(data.total_weight_kg));
      } else {
        alert('Remessa de expedição não encontrada');
        router.push('/expedicao');
      }
    } catch (err) {
      console.error('Erro ao buscar remessa:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipment();
  }, [shipmentId]);

  const handleConfirmShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipment) return;

    if (!confirm(
      'Atenção: A confirmação da expedição realizará a SAÍDA FÍSICA REAL DO ESTOQUE via movimentação rastreada, consumirá as reservas e finalizará o pedido. Deseja continuar?'
    )) {
      return;
    }

    try {
      setSubmitting(true);
      const idempotencyKey = `ship-confirm-${shipment.id}-${Date.now()}`;

      const res = await fetch(`/api/expedicao/${shipment.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrier_name: carrierName,
          tracking_code: trackingCode,
          packages_count: Number(packagesCount) || 1,
          total_weight_kg: Number(totalWeight) || 0,
          notes,
          idempotency_key: idempotencyKey,
        }),
      });

      if (res.ok) {
        alert('Expedição confirmada com sucesso! Saída física do estoque realizada e pedido FINALIZADO.');
        fetchShipment();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao confirmar expedição');
      }
    } catch {
      alert('Erro de comunicação com o servidor');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !shipment) {
    return (
      <AppLayout requiredPermission="SHIPPING_VIEW">
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando dados da remessa de expedição...
        </div>
      </AppLayout>
    );
  }

  const isShipped = shipment.status === 'EXPEDIDO';
  const totalUnits = shipment.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <AppLayout requiredPermission="SHIPPING_VIEW">
      <div className="space-y-3.5 pb-5">
        {/* Topbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/expedicao"
              className="p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 transition border border-slate-200 shadow-xs"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  Remessa de Expedição {shipment.shipment_number}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isShipped
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                }`}>
                  {shipment.status}
                </span>
              </div>
              <p className="text-slate-500 text-xs mt-0.5">
                Pedido de Venda: <strong className="text-slate-800">{shipment.order?.order_number}</strong> • Depósito: <strong className="text-slate-800">{shipment.order?.warehouse_nome}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={fetchShipment}
            className="p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 transition border border-slate-200 shadow-xs self-start sm:self-auto"
            title="Recarregar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Alerta de Status / Regra de Negócio */}
        {isShipped ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 shadow-xs">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700">
              <strong className="text-emerald-800 block text-sm font-semibold">Mercadoria Despachada com Sucesso</strong>
              A saída física real do estoque foi registrada no armazém via movimentação oficial, as alocações reservadas foram consumidas e o pedido encontra-se no estado FINALIZADO.
              <div className="text-slate-500 mt-1">
                Data do despacho: {new Date(shipment.shipped_at!).toLocaleString('pt-BR')}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700">
              <strong className="text-blue-800 block text-sm font-semibold">Pronto para Liberação Física</strong>
              Esta remessa passou por separação e conferência cega. Ao confirmar o despacho abaixo, o sistema debitará o saldo físico das posições de estoque correspondentes e concluirá a operação.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Formulário de Expedição */}
          <div className="md:col-span-2 space-y-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-4">
                <Truck className="w-4 h-4 text-emerald-600" />
                Dados do Despacho & Transporte
              </h2>

              <form onSubmit={handleConfirmShipment} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Transportadora / Veículo:
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Transportadora Expresso, Frota Própria..."
                      value={carrierName}
                      onChange={(e) => setCarrierName(e.target.value)}
                      disabled={isShipped}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs disabled:bg-slate-50 disabled:text-slate-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Código de Rastreio / Conhecimento:
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: BR123456789 ou Romaneio #8472"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      disabled={isShipped}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Quantidade de Volumes / Caixas:
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={packagesCount}
                      onChange={(e) => setPackagesCount(e.target.value)}
                      disabled={isShipped}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs disabled:bg-slate-50 disabled:text-slate-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Peso Total Aferido (kg):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Ex: 12.5"
                      value={totalWeight}
                      onChange={(e) => setTotalWeight(e.target.value)}
                      disabled={isShipped}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Observações da Expedição:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Observações do carregamento ou instruções para entrega..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    disabled={isShipped}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                {!isShipped && (
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      {submitting ? 'Processando saída de estoque...' : 'Confirmar Despacho & Baixa Real do Estoque'}
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Itens da Remessa */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
                <Package className="w-4 h-4 text-slate-500" />
                Itens a Expedir ({shipment.items.length} produtos / {totalUnits} unidades)
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50/80 text-slate-600 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5">Produto</th>
                      <th className="px-3 py-2.5">SKU</th>
                      <th className="px-3 py-2.5 text-right">Qtd</th>
                      <th className="px-3 py-2.5 text-right">Unitário</th>
                      <th className="px-3 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shipment.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{item.product_nome}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">{item.product_sku}</td>
                        <td className="px-3 py-2.5 text-right font-medium text-slate-800">{item.quantity} un</td>
                        <td className="px-3 py-2.5 text-right text-slate-600">R$ {item.unit_price.toFixed(2)}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-700">R$ {item.subtotal.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Dados do Cliente e Endereço */}
          <div className="space-y-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-4">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Dados do Destinatário
              </h2>

              <div className="text-xs text-slate-700 space-y-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-slate-500 block">Razão Social / Nome:</span>
                  <strong className="text-slate-900 text-sm">{shipment.customer?.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Documento:</span>
                  <span className="font-mono text-slate-800 font-medium">{shipment.customer?.document}</span>
                </div>
                {shipment.customer?.phone && (
                  <div>
                    <span className="text-slate-500 block">Telefone:</span>
                    <span className="text-slate-800 font-medium">{shipment.customer?.phone}</span>
                  </div>
                )}
              </div>

              <div>
                <span className="text-slate-600 block text-xs mb-1.5 flex items-center gap-1 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-rose-600" /> Endereço de Entrega:
                </span>
                {shipment.order?.delivery_address ? (
                  <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <p className="font-semibold text-slate-900">
                      {shipment.order.delivery_address.street}, {shipment.order.delivery_address.number}
                      {shipment.order.delivery_address.complement ? ` - ${shipment.order.delivery_address.complement}` : ''}
                    </p>
                    <p className="text-slate-500">
                      {shipment.order.delivery_address.neighborhood}
                    </p>
                    <p className="text-slate-800 font-medium">
                      {shipment.order.delivery_address.city} - {shipment.order.delivery_address.state}
                    </p>
                    <p className="text-slate-500 font-mono">
                      CEP: {shipment.order.delivery_address.zip_code}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Endereço padrão do cadastro</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default function ShipmentDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ShipmentDetailContent />
    </Suspense>
  );
}
