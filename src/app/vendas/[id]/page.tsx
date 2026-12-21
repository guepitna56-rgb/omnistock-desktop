'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ShoppingBag, 
  ArrowLeft, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Boxes, 
  MapPin, 
  Building2, 
  UserCheck, 
  AlertCircle, 
  Calendar,
  FileText,
  DollarSign
} from 'lucide-react';

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  product_unit: string;
  quantity: number;
  unit_price: number;
  discount: number;
  subtotal: number;
  reserved_quantity: number;
  reservations?: Array<{
    id: string;
    location_codigo: string;
    location_nome: string;
    quantity: number;
  }>;
}

interface StatusHistory {
  id: string;
  previous_status?: string;
  new_status: string;
  user_name?: string;
  notes?: string;
  created_at: string;
}

interface OrderDetail {
  id: string;
  order_number: string;
  order_date: string;
  expected_delivery_date?: string;
  status: string;
  subtotal: number;
  discount: number;
  freight: number;
  total: number;
  payment_method?: string;
  payment_terms?: string;
  notes?: string;
  created_at: string;
  approved_at?: string;
  cancelled_at?: string;
  cancel_reason?: string;
  customer?: {
    id: string;
    name: string;
    document: string;
    email: string;
    phone: string;
    status: string;
  };
  seller?: {
    id: string;
    nome: string;
    email: string;
  };
  warehouse?: {
    id: string;
    nome: string;
    codigo: string;
  };
  delivery_address_snapshot?: {
    street: string;
    number: string;
    neighborhood: string;
    city: string;
    state: string;
    zip_code: string;
  };
  items: OrderItem[];
  status_history: StatusHistory[];
}

function VendaDetalhesContent() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/vendas/${id}`);
      if (res.ok) {
        const data = await res.json();
        setOrder(data.order);
      } else {
        setMsg({ type: 'error', text: 'Pedido de venda não encontrado' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Erro ao carregar dados do pedido' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleApprove = async () => {
    if (!confirm('Deseja aprovar este pedido? O estoque correspondente será reservado no depósito.')) return;
    try {
      setActionLoading(true);
      setMsg(null);
      const idempotencyKey = `appr-${id}-${Date.now()}`;

      const res = await fetch(`/api/vendas/${id}/aprovar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idempotency_key: idempotencyKey }),
      });

      const data = await res.json();
      if (res.ok) {
        setMsg({
          type: 'success',
          text: 'Pedido aprovado com sucesso! Estoque reservado para separação futura.',
        });
        fetchOrder();
      } else {
        setMsg({ type: 'error', text: data.error || 'Erro ao aprovar pedido' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Erro ao conectar ao servidor para aprovação' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setMsg(null);

      const res = await fetch(`/api/vendas/${id}/cancelar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cancel_reason: cancelReason }),
      });

      const data = await res.json();
      if (res.ok) {
        setShowCancelModal(false);
        setCancelReason('');
        setMsg({
          type: 'success',
          text: 'Pedido cancelado e reservas de estoque liberadas!',
        });
        fetchOrder();
      } else {
        setMsg({ type: 'error', text: data.error || 'Erro ao cancelar pedido' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Erro ao cancelar pedido' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Carregando detalhes do pedido...
      </div>
    );
  }

  if (!order) {
    return (
      <AppLayout requiredPermission="SALES_VIEW">
        <div className="p-12 text-center text-slate-400 space-y-3">
          <ShoppingBag className="w-9 h-9 text-slate-600 mx-auto" />
          <p className="text-base text-slate-300">Pedido não localizado</p>
          <Link href="/vendas" className="inline-block text-blue-400 text-sm hover:underline">
            Voltar para listagem
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isDraftOrPending = order.status === 'RASCUNHO' || order.status === 'AGUARDANDO_APROVACAO';
  const isApproved = order.status === 'AGUARDANDO_SEPARACAO';
  const isCancelled = order.status === 'CANCELADO';

  return (
    <AppLayout requiredPermission="SALES_VIEW">
      <div className="space-y-3.5">
      {/* Topo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/vendas"
            className="p-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xl font-bold text-blue-600">
                {order.order_number}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  isApproved
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : isDraftOrPending
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : isCancelled
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {order.status === 'AGUARDANDO_SEPARACAO' ? 'Aguardando Separação (Estoque Reservado)' : order.status}
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-1">
              Emitido em {order.order_date} • Criado em {new Date(order.created_at).toLocaleString('pt-BR')}
            </p>
          </div>
        </div>

        {/* Ações Operacionais */}
        <div className="flex items-center gap-2">
          {isDraftOrPending && (
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-semibold transition-colors shadow-xs disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {actionLoading ? 'Processando...' : 'Aprovar & Reservar Estoque'}
            </button>
          )}

          {!isCancelled && order.status !== 'FINALIZADO' && (
            <button
              onClick={() => setShowCancelModal(true)}
              disabled={actionLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-sm font-semibold transition-colors shadow-xs disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Cancelar Pedido
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${
            msg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {msg.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Grid de Informações */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Card Cliente */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm border-b border-slate-100 pb-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            Dados do Cliente
          </div>
          <div className="text-sm">
            <p className="font-bold text-slate-900">{order.customer?.name}</p>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{order.customer?.document}</p>
            <p className="text-xs text-slate-500 mt-1">{order.customer?.email}</p>
            <p className="text-xs text-slate-500">{order.customer?.phone}</p>
          </div>
        </div>

        {/* Card Endereço de Entrega */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm border-b border-slate-100 pb-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Endereço de Entrega
          </div>
          <div className="text-sm text-slate-700">
            {order.delivery_address_snapshot ? (
              <>
                <p className="font-semibold text-slate-900">
                  {order.delivery_address_snapshot.street}, {order.delivery_address_snapshot.number}
                </p>
                <p className="text-xs text-slate-500">
                  {order.delivery_address_snapshot.neighborhood} — {order.delivery_address_snapshot.city}/{order.delivery_address_snapshot.state}
                </p>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  CEP: {order.delivery_address_snapshot.zip_code}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 italic">Endereço padrão do cadastro</p>
            )}
          </div>
        </div>

        {/* Card Logística & Vendedor */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm border-b border-slate-100 pb-2">
            <Boxes className="w-4 h-4 text-purple-600" />
            Depósito & Vendedor
          </div>
          <div className="text-sm text-slate-700 space-y-1">
            <div>
              <span className="text-slate-500 text-xs block">Depósito Atendente:</span>
              <span className="font-semibold text-slate-900">
                {order.warehouse?.nome} ({order.warehouse?.codigo})
              </span>
            </div>
            <div>
              <span className="text-slate-500 text-xs block">Vendedor Responsável:</span>
              <span className="text-slate-800 font-medium">{order.seller?.nome}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabela de Itens e Reservas */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-3 p-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Boxes className="w-5 h-5 text-blue-600" />
            Itens do Pedido & Reservas de Estoque
          </h2>
          <span className="text-xs text-slate-500">{order.items.length} itens cadastrados</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs text-slate-600 font-semibold uppercase">
                <th className="py-3 px-3">Item / SKU</th>
                <th className="py-3 px-3">Qtd Solicitada</th>
                <th className="py-3 px-3">Qtd Reservada</th>
                <th className="py-3 px-3">Preço Unit.</th>
                <th className="py-3 px-3">Desconto</th>
                <th className="py-3 px-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{item.product_name}</div>
                    <div className="text-xs text-slate-500 font-mono">SKU: {item.product_sku}</div>
                    {/* Alocações físicas se reservado */}
                    {item.reservations && item.reservations.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.reservations.map((res) => (
                          <span
                            key={res.id}
                            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono"
                          >
                            <Boxes className="w-3 h-3" />
                            {res.location_codigo}: {res.quantity} {item.product_unit}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-800">
                    {item.quantity} {item.product_unit}
                  </td>
                  <td className="py-3 px-3">
                    {item.reserved_quantity > 0 ? (
                      <span className="font-mono font-bold text-emerald-700">
                        {item.reserved_quantity} {item.product_unit}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs italic">Não reservado</span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-700">
                    R$ {item.unit_price.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 font-mono text-amber-700 text-xs font-semibold">
                    {item.discount > 0 ? `- R$ ${item.discount.toFixed(2)}` : 'R$ 0,00'}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-right text-slate-900">
                    R$ {item.subtotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Resumo Financeiro */}
        <div className="border-t border-slate-100 pt-4 flex flex-col items-end space-y-1.5 text-sm">
          <div className="flex justify-between w-64 text-slate-500">
            <span>Subtotal:</span>
            <span className="font-mono text-slate-800 font-medium">R$ {order.subtotal.toFixed(2)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between w-64 text-amber-700 font-medium">
              <span>Desconto Geral:</span>
              <span className="font-mono">- R$ {order.discount.toFixed(2)}</span>
            </div>
          )}
          {order.freight > 0 && (
            <div className="flex justify-between w-64 text-slate-500">
              <span>Frete:</span>
              <span className="font-mono text-slate-800 font-medium">+ R$ {order.freight.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between w-64 pt-2 border-t border-slate-200 font-bold text-base text-slate-900">
            <span>Total Geral:</span>
            <span className="font-mono text-emerald-700 text-lg font-extrabold">R$ {order.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Linha do Tempo de Status (Auditoria Operacional) */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600" />
          Histórico Operacional & Trilha de Auditoria
        </h3>
        <div className="space-y-3">
          {order.status_history.map((h, index) => (
            <div key={h.id || index} className="flex items-start gap-3 text-xs">
              <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{h.new_status}</span>
                  <span className="text-slate-500">
                    por {h.user_name || 'Usuário'} em {new Date(h.created_at).toLocaleString('pt-BR')}
                  </span>
                </div>
                {h.notes && <p className="text-slate-600 mt-0.5">{h.notes}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal de Cancelamento */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-3.5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
                <XCircle className="w-5 h-5" />
                Confirmar Cancelamento
              </h3>
              <button onClick={() => setShowCancelModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              O cancelamento irá estornar automaticamente todas as reservas de estoque alocadas para este pedido.
            </p>

            <form onSubmit={handleCancel} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motivo do Cancelamento *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ex: Desistência do cliente, limite excedido, erro de digitação..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium shadow-xs transition"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                >
                  {actionLoading ? 'Cancelando...' : 'Confirmar Cancelamento'}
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

export default function VendaDetalhesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-500">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando pedido...
        </div>
      }
    >
      <VendaDetalhesContent />
    </Suspense>
  );
}
