'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ShoppingBag, 
  ArrowLeft, 
  Save, 
  Plus, 
  Trash2, 
  Building2, 
  Warehouse, 
  UserCheck, 
  CreditCard, 
  AlertCircle,
  AlertTriangle,
  Boxes
} from 'lucide-react';

interface CustomerOption {
  id: string;
  name: string;
  code: string;
  document: string;
  status: string;
  credit_limit?: number;
  assigned_seller_id?: string;
  default_address?: {
    id: string;
    street: string;
    number: string;
    city: string;
    state: string;
  };
}

interface WarehouseOption {
  id: string;
  nome: string;
  codigo: string;
}

interface SellerOption {
  id: string;
  nome: string;
  email: string;
}

interface ProductOption {
  id: string;
  nome: string;
  sku: string;
  unidade: string;
  preco_venda: number;
  preco_minimo?: number;
  estoque_total?: number;
}

interface OrderItemRow {
  product_id: string;
  quantity: number;
  unit_price: number;
  discount: number;
  subtotal: number;
  notes?: string;
}

function NovoPedidoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCustomerId = searchParams.get('cliente') || '';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auxiliares
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [sellers, setSellers] = useState<SellerOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  // Form State
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [warehouseId, setWarehouseId] = useState('');
  const [sellerId, setSellerId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BOLETO');
  const [paymentTerms, setPaymentTerms] = useState('28 DDL');
  const [generalDiscount, setGeneralDiscount] = useState('0');
  const [freight, setFreight] = useState('0');
  const [notes, setNotes] = useState('');

  // Itens
  const [items, setItems] = useState<OrderItemRow[]>([]);

  // Mapa de estoque em tempo real por produto no depósito selecionado
  const [stockMap, setStockMap] = useState<Record<string, { total: number; available: number; reserved: number }>>({});
  const [loadingStock, setLoadingStock] = useState(false);

  // Carregar dados iniciais
  useEffect(() => {
    async function loadAuxData() {
      try {
        const [resCust, resWh, resSell, resProd] = await Promise.all([
          fetch('/api/clientes'),
          fetch('/api/depositos'),
          fetch('/api/vendedores'),
          fetch('/api/produtos'),
        ]);

        if (resCust.ok) {
          const d = await resCust.json();
          setCustomers(d.customers || []);
        }
        if (resWh.ok) {
          const d = await resWh.json();
          const activeWh = (d.warehouses || []).filter((w: any) => w.status === 'ATIVO');
          setWarehouses(activeWh);
          if (activeWh.length > 0 && !warehouseId) {
            setWarehouseId(activeWh[0].id);
          }
        }
        if (resSell.ok) {
          const d = await resSell.json();
          setSellers(d.sellers || []);
        }
        if (resProd.ok) {
          const d = await resProd.json();
          setProducts(d.products || []);
        }
      } catch (err) {
        console.error('Erro ao carregar dados auxiliares:', err);
      }
    }
    loadAuxData();
  }, []);

  // Monitora e carrega saldos de estoque quando o depósito ou produtos mudam
  useEffect(() => {
    if (!warehouseId || products.length === 0) return;

    let isMounted = true;
    async function fetchStock() {
      setLoadingStock(true);
      try {
        const entries = await Promise.all(
          products.map(async (prod) => {
            try {
              const res = await fetch(`/api/estoque/saldos?product_id=${prod.id}&warehouse_id=${warehouseId}`);
              if (res.ok) {
                const data = await res.json();
                return [
                  prod.id,
                  {
                    total: data.total ?? data.balance ?? 0,
                    available: data.available !== undefined ? data.available : (data.total ?? data.balance ?? 0),
                    reserved: data.reserved ?? 0,
                  },
                ] as const;
              }
            } catch {}
            return [prod.id, { total: 0, available: 0, reserved: 0 }] as const;
          })
        );
        if (isMounted) {
          setStockMap(Object.fromEntries(entries));
        }
      } finally {
        if (isMounted) setLoadingStock(false);
      }
    }

    fetchStock();
    return () => {
      isMounted = false;
    };
  }, [warehouseId, products]);

  // Quando seleciona cliente, atualiza vendedor padrão se houver
  useEffect(() => {
    if (customerId) {
      const selected = customers.find((c) => c.id === customerId);
      if (selected && selected.assigned_seller_id) {
        setSellerId(selected.assigned_seller_id);
      }
    }
  }, [customerId, customers]);

  // Manipulação de Itens
  const handleAddItem = () => {
    if (products.length === 0) return;
    const firstProd = products[0];
    const initialPrice = firstProd.preco_venda || 0;
    setItems([
      ...items,
      {
        product_id: firstProd.id,
        quantity: 1,
        unit_price: initialPrice,
        discount: 0,
        subtotal: initialPrice,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof OrderItemRow, value: any) => {
    const updated = [...items];
    const current = { ...updated[index], [field]: value };

    if (field === 'product_id') {
      const prod = products.find((p) => p.id === value);
      if (prod) {
        current.unit_price = prod.preco_venda || 0;
      }
    }

    const qty = Number(current.quantity) || 0;
    const price = Number(current.unit_price) || 0;
    const disc = Number(current.discount) || 0;
    current.subtotal = Math.max(0, qty * price - disc);

    updated[index] = current;
    setItems(updated);
  };

  // Cálculos de totais
  const subtotalItens = items.reduce((sum, item) => sum + item.subtotal, 0);
  const descGeral = Number(generalDiscount) || 0;
  const valorFrete = Number(freight) || 0;
  const totalPedido = Math.max(0, subtotalItens - descGeral + valorFrete);

  // Verificação em tempo real de saldo insuficiente
  const itemsWithInsufficientStock = items.filter((item) => {
    const avail = stockMap[item.product_id]?.available ?? 0;
    return item.quantity > avail;
  });
  const hasInsufficientStock = itemsWithInsufficientStock.length > 0;

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const handleSubmit = async (submitStatus: 'RASCUNHO' | 'AGUARDANDO_APROVACAO') => {
    setError(null);

    if (!customerId) {
      setError('Selecione um cliente para o pedido');
      return;
    }
    if (selectedCustomer && selectedCustomer.status === 'BLOQUEADO') {
      setError('Este cliente está BLOQUEADO para novas compras.');
      return;
    }
    if (!warehouseId) {
      setError('Selecione um depósito de atendimento');
      return;
    }
    if (!sellerId) {
      setError('Selecione o vendedor responsável');
      return;
    }
    if (items.length === 0) {
      setError('Adicione pelo menos 1 item ao pedido');
      return;
    }

    if (submitStatus === 'AGUARDANDO_APROVACAO' && hasInsufficientStock) {
      setError('Bloqueio operacional: Existem produtos no pedido cuja quantidade solicitada excede o estoque físico disponível no depósito selecionado. Ajuste as quantidades antes de aprovar.');
      return;
    }

    try {
      setLoading(true);

      const payload = {
        customer_id: customerId,
        seller_id: sellerId,
        warehouse_id: warehouseId,
        order_date: orderDate,
        expected_delivery_date: expectedDeliveryDate || undefined,
        discount: descGeral,
        freight: valorFrete,
        payment_method: paymentMethod,
        payment_terms: paymentTerms,
        notes: notes || undefined,
        status: submitStatus,
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
          discount: Number(i.discount) || 0,
          notes: i.notes || undefined,
        })),
      };

      const res = await fetch('/api/vendas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao criar pedido de venda');
      }

      router.push(`/vendas/${data.order.id}`);
    } catch (err: any) {
      setError(err?.message || 'Erro ao processar pedido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout requiredPermission="SALES_CREATE">
      <div className="space-y-3.5">
        {/* Topo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/vendas"
              className="p-2 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-blue-600" />
                Emitir Novo Pedido de Venda
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Informe o cliente, depósito, itens e condições comerciais.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {selectedCustomer && selectedCustomer.status === 'BLOQUEADO' && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Atenção: Este cliente está com BLOQUEIO comercial. O pedido não poderá ser aprovado.</span>
          </div>
        )}

        {/* Formulário Principal */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Seção Esquerda: Cabeçalho do Pedido */}
          <div className="md:col-span-2 space-y-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Informações Gerais do Pedido
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Cliente *
                  </label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  >
                    <option value="">Selecione o Cliente...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code} - {c.document}) {c.status === 'BLOQUEADO' ? '⚠️ BLOQUEADO' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Depósito de Saída / Faturamento *
                  </label>
                  <select
                    required
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  >
                    <option value="">Selecione o Depósito...</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nome} ({w.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Vendedor Responsável *
                  </label>
                  <select
                    required
                    value={sellerId}
                    onChange={(e) => setSellerId(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  >
                    <option value="">Selecione o Vendedor...</option>
                    {sellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome} ({s.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Data de Emissão
                  </label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Previsão de Entrega
                  </label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>
              </div>
            </div>

            {/* Seção Itens do Pedido */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Boxes className="w-5 h-5 text-blue-600" />
                  Itens do Pedido ({items.length})
                </h2>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Produto
                </button>
              </div>

              {items.length === 0 ? (
                <div className="p-4 text-center text-slate-500 border border-dashed border-slate-200 rounded-lg">
                  <p className="text-sm">Nenhum item adicionado ao pedido.</p>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="mt-2 text-xs text-blue-600 hover:underline font-medium cursor-pointer"
                  >
                    Clique aqui para adicionar o primeiro produto
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item, index) => {
                    const prod = products.find((p) => p.id === item.product_id);
                    return (
                      <div
                        key={index}
                        className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                          <div className="md:col-span-5">
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Produto #{index + 1}
                            </label>
                            <select
                              value={item.product_id}
                              onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.nome} (SKU: {p.sku}) — Tab: R$ {p.preco_venda.toFixed(2)}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Qtd ({prod?.unidade || 'UN'})
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Preço Unit. (R$)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unit_price}
                              onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Subtotal (R$)
                            </label>
                            <div className="py-1.5 font-mono font-bold text-xs text-slate-900">
                              R$ {item.subtotal.toFixed(2)}
                            </div>
                          </div>

                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(index)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded transition-colors cursor-pointer"
                              title="Remover item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Feedback de Estoque em Tempo Real & Bloqueio Operacional */}
                        {(() => {
                          const itemStock = stockMap[item.product_id] || { total: 0, available: 0, reserved: 0 };
                          const isInsufficient = item.quantity > itemStock.available;

                          return (
                            <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="text-slate-500">Saldo no depósito:</span>
                                <span
                                  className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                                    itemStock.available >= item.quantity
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}
                                >
                                  {itemStock.available} {prod?.unidade || 'UN'} disponíveis
                                </span>
                                {itemStock.reserved > 0 && (
                                  <span className="text-slate-500 text-[11px]">
                                    ({itemStock.reserved} reservados em outros pedidos)
                                  </span>
                                )}
                              </div>

                              {isInsufficient && (
                                <div className="text-xs text-rose-700 font-bold flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>Bloqueio: Qtd ({item.quantity}) excede estoque disponível ({itemStock.available})!</span>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {prod?.preco_minimo && item.unit_price < prod.preco_minimo && (
                          <div className="text-xs text-amber-700 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                            Abaixo do preço mínimo de tabela (R$ {prod.preco_minimo.toFixed(2)})
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Seção Direita: Resumo Financeiro & Condições */}
          <div className="space-y-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Resumo do Pedido
              </h2>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Itens:</span>
                  <span className="font-mono text-slate-900 font-semibold">R$ {subtotalItens.toFixed(2)}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Desconto Geral (R$):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={generalDiscount}
                    onChange={(e) => setGeneralDiscount(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Valor do Frete (R$):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={freight}
                    onChange={(e) => setFreight(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                  <span className="font-bold text-slate-900">Total do Pedido:</span>
                  <span className="text-xl font-bold font-mono text-emerald-600">
                    R$ {totalPedido.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Forma de Pagamento
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  >
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="PIX">PIX</option>
                    <option value="CARTAO">Cartão de Crédito</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="A_VISTA">Dinheiro / À Vista</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Condição de Pagamento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 28 DDL"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Observações do Pedido
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Instruções de entrega ou faturamento..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                  />
                </div>
              </div>

              {/* Alerta de Bloqueio Ativo por Estoque Insuficiente */}
              {hasInsufficientStock && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs space-y-1.5 shadow-xs">
                  <div className="flex items-center gap-1.5 text-rose-800 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Bloqueio Ativo: Venda Sem Estoque</span>
                  </div>
                  <p className="text-rose-700 leading-relaxed text-[11px]">
                    Existem <strong>{itemsWithInsufficientStock.length} produto(s)</strong> cuja quantidade pedida é superior ao saldo físico disponível. A aprovação foi travada para prevenir furo de estoque.
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  disabled={loading || hasInsufficientStock}
                  onClick={() => handleSubmit('AGUARDANDO_APROVACAO')}
                  className={`w-full py-2.5 rounded-lg font-bold text-sm transition-all shadow-xs flex items-center justify-center gap-2 ${
                    hasInsufficientStock
                      ? 'bg-rose-100 border border-rose-200 text-rose-600 cursor-not-allowed opacity-80'
                      : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50'
                  }`}
                  title={hasInsufficientStock ? 'Corrija os itens sem saldo antes de solicitar aprovação' : undefined}
                >
                  {hasInsufficientStock ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Bloqueado: Saldo Insuficiente</span>
                    </>
                  ) : loading ? (
                    'Processando...'
                  ) : (
                    'Salvar & Solicitar Aprovação'
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSubmit('RASCUNHO')}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Salvar como Rascunho
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default function NovoPedidoPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando formulário de pedido...
        </div>
      }
    >
      <NovoPedidoContent />
    </Suspense>
  );
}
