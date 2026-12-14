'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  ShoppingCart, 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Save, 
  Loader2, 
  AlertCircle, 
  Building2, 
  Warehouse, 
  Calendar, 
  DollarSign,
  Package,
  Search
} from 'lucide-react';

interface SupplierOption {
  id: string;
  razao_social: string;
  nome_fantasia: string;
  status: string;
}

interface WarehouseOption {
  id: string;
  nome: string;
  codigo: string;
  status: string;
}

interface ProductOption {
  id: string;
  nome: string;
  sku: string;
  unidade: string;
  custo: number;
  estoque_minimo: number;
  estoque_maximo: number;
  status: string;
}

interface OrderItemForm {
  product_id: string;
  produto_nome?: string;
  produto_sku?: string;
  produto_unidade?: string;
  quantity: number;
  unit_cost: number;
  discount: number;
  subtotal: number;
  notes?: string;
}

function NovaCompraContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preSelectedSupplier = searchParams.get('supplier_id') || '';
  const preSelectedProduct = searchParams.get('produto_id') || '';

  const { hasPermission } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  // Dados do pedido
  const [supplierId, setSupplierId] = useState(preSelectedSupplier);
  const [warehouseId, setWarehouseId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [discount, setDiscount] = useState('0');
  const [freight, setFreight] = useState('0');
  const [otherCosts, setOtherCosts] = useState('0');
  const [notes, setNotes] = useState('');

  // Itens
  const [items, setItems] = useState<OrderItemForm[]>([]);

  // Carregar dados de apoio
  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [resSup, resWh, resProd] = await Promise.all([
          fetch('/api/fornecedores?pageSize=100&status=ATIVO'),
          fetch('/api/depositos'),
          fetch('/api/produtos?pageSize=100&status=ATIVO'),
        ]);

        if (resSup.ok) {
          const data = await resSup.json();
          setSuppliers(data.suppliers || []);
        }

        if (resWh.ok) {
          const data = await resWh.json();
          const activeWh = (data.warehouses || []).filter((w: any) => w.status === 'ATIVO');
          setWarehouses(activeWh);
          if (activeWh.length > 0) {
            setWarehouseId(activeWh[0].id);
          }
        }

        if (resProd.ok) {
          const data = await resProd.json();
          const prodList: ProductOption[] = data.products || [];
          setProducts(prodList);

          // Se veio produto pré-selecionado pelo alerta de estoque
          if (preSelectedProduct) {
            const found = prodList.find((p) => p.id === preSelectedProduct);
            if (found) {
              const suggestedQtd = Math.max(1, (found.estoque_maximo || 100) - (found.estoque_minimo || 10));
              setItems([
                {
                  product_id: found.id,
                  produto_nome: found.nome,
                  produto_sku: found.sku,
                  produto_unidade: found.unidade,
                  quantity: suggestedQtd,
                  unit_cost: found.custo || 0,
                  discount: 0,
                  subtotal: suggestedQtd * (found.custo || 0),
                },
              ]);
            }
          }
        }
      } catch (err: any) {
        setError(err.message || 'Erro ao carregar dados iniciais');
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, [preSelectedProduct]);

  // Adicionar item à compra
  const handleAddItem = (productId: string) => {
    if (!productId) return;
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    // Verificar se já está na lista
    if (items.some((i) => i.product_id === productId)) {
      alert('Este produto já foi adicionado ao pedido.');
      return;
    }

    const newItem: OrderItemForm = {
      product_id: prod.id,
      produto_nome: prod.nome,
      produto_sku: prod.sku,
      produto_unidade: prod.unidade,
      quantity: 1,
      unit_cost: prod.custo || 0,
      discount: 0,
      subtotal: prod.custo || 0,
    };

    setItems([...items, newItem]);
  };

  const handleUpdateItem = (index: number, field: keyof OrderItemForm, value: any) => {
    const updated = [...items];
    const current = { ...updated[index], [field]: value };

    // Recalcular subtotal
    const q = Number(current.quantity) || 0;
    const c = Number(current.unit_cost) || 0;
    const d = Number(current.discount) || 0;
    current.subtotal = Math.max(0, q * c - d);

    updated[index] = current;
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Cálculos consolidados
  const subtotalGeral = items.reduce((sum, it) => sum + it.subtotal, 0);
  const totalGeral = Math.max(
    0,
    subtotalGeral - (Number(discount) || 0) + (Number(freight) || 0) + (Number(otherCosts) || 0)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supplierId) {
      setError('Selecione o fornecedor.');
      return;
    }
    if (!warehouseId) {
      setError('Selecione o depósito de destino.');
      return;
    }
    if (items.length === 0) {
      setError('Adicione pelo menos um produto ao pedido de compra.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/compras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplier_id: supplierId,
          warehouse_id: warehouseId,
          order_date: orderDate,
          expected_delivery_date: expectedDeliveryDate || undefined,
          notes,
          discount: Number(discount) || 0,
          freight: Number(freight) || 0,
          other_costs: Number(otherCosts) || 0,
          items: items.map((it) => ({
            product_id: it.product_id,
            quantity: Number(it.quantity),
            unit_cost: Number(it.unit_cost),
            discount: Number(it.discount) || 0,
            notes: it.notes,
          })),
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao criar pedido de compra');
      }

      const created = await res.json();
      router.push(`/compras/${created.order.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="PURCHASES_CREATE">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
          <p className="text-sm text-slate-500">Preparando formulário de compra...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout requiredPermission="PURCHASES_CREATE">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/compras"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <ShoppingCart className="w-6 h-6 text-blue-600" />
                Novo Pedido de Compra
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Monte a requisição de compras para reabastecimento de produtos
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações Gerais */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="w-4 h-4 text-slate-500" />
              Dados Gerais do Pedido
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Fornecedor *
                </label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione o fornecedor...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.razao_social} {s.nome_fantasia ? `(${s.nome_fantasia})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Depósito de Destino *
                </label>
                <select
                  required
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecione o armazém...</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nome} ({w.codigo})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Data do Pedido *
                </label>
                <input
                  type="date"
                  required
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Previsão de Entrega
                </label>
                <input
                  type="date"
                  value={expectedDeliveryDate}
                  onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Observações Gerais
                </label>
                <input
                  type="text"
                  placeholder="Instruções de entrega, condições de faturamento, prazos..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Produtos e Itens da Compra */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-slate-500" />
                Produtos do Pedido ({items.length})
              </h2>

              {/* Seletor rápido de produto */}
              <div className="flex items-center gap-2">
                <select
                  id="select-add-product"
                  className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onChange={(e) => {
                    handleAddItem(e.target.value);
                    e.target.value = '';
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>
                    + Adicionar produto do catálogo...
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} (SKU: {p.sku})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm border-2 border-dashed border-slate-200 rounded-lg">
                Nenhum produto adicionado ainda. Selecione um produto acima para incluir no pedido.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
                      <th className="py-2.5 px-3">Produto</th>
                      <th className="py-2.5 px-3 w-28 text-center">Quantidade</th>
                      <th className="py-2.5 px-3 w-32 text-right">Custo Unitário</th>
                      <th className="py-2.5 px-3 w-28 text-right">Desconto (R$)</th>
                      <th className="py-2.5 px-3 w-32 text-right">Subtotal</th>
                      <th className="py-2.5 px-3 w-12 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {items.map((item, idx) => (
                      <tr key={item.product_id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{item.produto_nome}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            SKU: {item.produto_sku} • Unidade: {item.produto_unidade}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleUpdateItem(idx, 'quantity', e.target.value)}
                            className="w-full text-center px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.unit_cost}
                            onChange={(e) => handleUpdateItem(idx, 'unit_cost', e.target.value)}
                            className="w-full text-right px-2 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.discount}
                            onChange={(e) => handleUpdateItem(idx, 'discount', e.target.value)}
                            className="w-full text-right px-2 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-rose-600"
                          />
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">
                          R$ {item.subtotal.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Remover produto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totais do Pedido */}
            <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row justify-end items-end gap-6 text-sm">
              <div className="w-full md:w-80 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal dos Itens:</span>
                  <span className="font-semibold text-slate-900">R$ {subtotalGeral.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center text-slate-600">
                  <span>Desconto Global:</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-28 text-right px-2 py-1 border border-slate-300 rounded text-xs text-rose-600 font-medium"
                  />
                </div>

                <div className="flex justify-between items-center text-slate-600">
                  <span>Frete:</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={freight}
                    onChange={(e) => setFreight(e.target.value)}
                    className="w-28 text-right px-2 py-1 border border-slate-300 rounded text-xs font-medium"
                  />
                </div>

                <div className="flex justify-between items-center text-slate-600">
                  <span>Outros Custos:</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={otherCosts}
                    onChange={(e) => setOtherCosts(e.target.value)}
                    className="w-28 text-right px-2 py-1 border border-slate-300 rounded text-xs font-medium"
                  />
                </div>

                <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                  <span>Valor Total:</span>
                  <span className="text-blue-700">R$ {totalGeral.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex items-center justify-end gap-3">
            <Link
              href="/compras"
              className="px-5 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" />
              Salvar como Rascunho
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

export default function NovaCompraPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <NovaCompraContent />
    </Suspense>
  );
}
