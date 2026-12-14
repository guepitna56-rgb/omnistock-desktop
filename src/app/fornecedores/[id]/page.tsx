'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Truck, 
  ChevronLeft, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Package, 
  ShoppingCart, 
  Plus, 
  Trash2, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  DollarSign,
  Clock,
  ExternalLink,
  Edit,
  X
} from 'lucide-react';

interface SupplierDetailData {
  supplier: {
    id: string;
    razao_social: string;
    nome_fantasia: string;
    cnpj_cpf: string;
    inscricao_estadual?: string;
    codigo_interno?: string;
    telefone?: string;
    celular?: string;
    email: string;
    site?: string;
    contato_principal?: string;
    observacoes?: string;
    status: 'ATIVO' | 'INATIVO';
    cep?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
    pais?: string;
    created_at: string;
  };
  compras: any[];
  produtos_fornecidos: any[];
  quantidade_compras: number;
  valor_total_comprado: number;
  ultima_compra: string | null;
}

function SupplierDetailContent() {
  const routeParams = useParams();
  const id = (routeParams?.id as string) || '';
  const router = useRouter();
  const { hasPermission } = useAuth();

  const [data, setData] = useState<SupplierDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'produtos' | 'compras'>('info');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal para vincular produto
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [modalForm, setModalForm] = useState({
    product_id: '',
    supplier_product_code: '',
    default_cost: '',
    lead_time_days: '',
    minimum_purchase_quantity: '1',
  });

  const fetchSupplierDetail = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/fornecedores/${id}`);
      if (!res.ok) throw new Error('Falha ao carregar detalhes do fornecedor');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const loadAllProducts = async () => {
    try {
      const res = await fetch('/api/produtos?pageSize=100');
      if (res.ok) {
        const json = await res.json();
        setAllProducts(json.products || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (id) {
      fetchSupplierDetail();
      loadAllProducts();
    }
  }, [id]);

  const handleLinkProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.product_id) {
      setMessage({ type: 'error', text: 'Selecione um produto' });
      return;
    }

    try {
      setModalLoading(true);
      const res = await fetch(`/api/fornecedores/${id}/produtos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: modalForm.product_id,
          supplier_product_code: modalForm.supplier_product_code,
          default_cost: modalForm.default_cost ? Number(modalForm.default_cost) : undefined,
          lead_time_days: modalForm.lead_time_days ? Number(modalForm.lead_time_days) : undefined,
          minimum_purchase_quantity: modalForm.minimum_purchase_quantity ? Number(modalForm.minimum_purchase_quantity) : 1,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Erro ao vincular produto');
      }

      setMessage({ type: 'success', text: 'Produto vinculado com sucesso!' });
      setIsModalOpen(false);
      setModalForm({
        product_id: '',
        supplier_product_code: '',
        default_cost: '',
        lead_time_days: '',
        minimum_purchase_quantity: '1',
      });
      fetchSupplierDetail();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setModalLoading(false);
    }
  };

  const handleUnlinkProduct = async (prodSupId: string) => {
    if (!confirm('Deseja realmente remover o vínculo deste produto com o fornecedor?')) return;

    try {
      const res = await fetch(`/api/fornecedores/${id}/produtos/${prodSupId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Erro ao desvincular produto');
      setMessage({ type: 'success', text: 'Vínculo removido com sucesso!' });
      fetchSupplierDetail();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  if (loading) {
    return (
      <AppLayout requiredPermission="SUPPLIERS_VIEW">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
          <p className="text-sm text-slate-500">Carregando detalhes do fornecedor...</p>
        </div>
      </AppLayout>
    );
  }

  if (!data || !data.supplier) {
    return (
      <AppLayout requiredPermission="SUPPLIERS_VIEW">
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h2 className="text-lg font-semibold text-slate-800">Fornecedor não encontrado</h2>
          <Link href="/fornecedores" className="mt-4 inline-flex items-center gap-2 text-blue-600 text-sm font-medium">
            <ChevronLeft className="w-4 h-4" /> Voltar para fornecedores
          </Link>
        </div>
      </AppLayout>
    );
  }

  const { supplier, compras, produtos_fornecidos, quantidade_compras, valor_total_comprado, ultima_compra } = data;

  return (
    <AppLayout requiredPermission="SUPPLIERS_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link
              href="/fornecedores"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors mt-1"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {supplier.razao_social}
                </h1>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                    supplier.status === 'ATIVO'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {supplier.status}
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-0.5">
                {supplier.nome_fantasia || 'Sem nome fantasia'} • CNPJ/CPF: <span className="font-mono">{supplier.cnpj_cpf}</span>
                {supplier.codigo_interno && ` • Cód: ${supplier.codigo_interno}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasPermission('PURCHASES_CREATE') && (
              <Link
                href={`/compras/novo?supplier_id=${supplier.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                Criar Pedido de Compra
              </Link>
            )}
          </div>
        </div>

        {/* Feedback */}
        {message && (
          <div
            className={`p-4 rounded-lg flex items-center justify-between text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {message.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600" />
              )}
              <span>{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-xs uppercase font-bold text-slate-400">
              Fechar
            </button>
          </div>
        )}

        {/* Métricas do Fornecedor */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">Pedidos de Compra</div>
              <div className="text-xl font-bold text-slate-900">{quantidade_compras}</div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">Total Comprado</div>
              <div className="text-xl font-bold text-slate-900">
                R$ {valor_total_comprado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase">Última Compra</div>
              <div className="text-sm font-bold text-slate-900">
                {ultima_compra ? new Date(ultima_compra).toLocaleDateString('pt-BR') : 'Nenhuma compra'}
              </div>
            </div>
          </div>
        </div>

        {/* Navegação por Abas */}
        <div className="border-b border-slate-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('info')}
              className={`py-3 px-1 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'info'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Informações Cadastrais
            </button>
            <button
              onClick={() => setActiveTab('produtos')}
              className={`py-3 px-1 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'produtos'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <span>Produtos Fornecidos</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600 font-semibold">
                {produtos_fornecidos.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('compras')}
              className={`py-3 px-1 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === 'compras'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <span>Histórico de Compras</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600 font-semibold">
                {compras.length}
              </span>
            </button>
          </nav>
        </div>

        {/* Conteúdo das Abas */}
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informações de Contato */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-500" />
                Comunicação e Contatos
              </h3>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase block">Contato Principal</span>
                  <span className="text-slate-800 font-medium">{supplier.contato_principal || 'Não informado'}</span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase block">E-mail Comercial</span>
                  <span className="text-slate-800">{supplier.email || 'Não informado'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase block">Telefone</span>
                    <span className="text-slate-800">{supplier.telefone || 'Não informado'}</span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase block">Celular / WhatsApp</span>
                    <span className="text-slate-800">{supplier.celular || 'Não informado'}</span>
                  </div>
                </div>
                {supplier.site && (
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase block">Website</span>
                    <a
                      href={supplier.site.startsWith('http') ? supplier.site : `https://${supplier.site}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      {supplier.site} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Endereço */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-500" />
                Localização e Endereço
              </h3>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase block">Logradouro</span>
                  <span className="text-slate-800">
                    {supplier.logradouro ? `${supplier.logradouro}, ${supplier.numero || 'S/N'}` : 'Não informado'}
                    {supplier.complemento ? ` (${supplier.complemento})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase block">Bairro</span>
                  <span className="text-slate-800">{supplier.bairro || 'Não informado'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase block">Cidade / UF</span>
                    <span className="text-slate-800">
                      {supplier.cidade ? `${supplier.cidade} - ${supplier.estado || ''}` : 'Não informado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase block">CEP</span>
                    <span className="text-slate-800 font-mono">{supplier.cep || 'Não informado'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Observações */}
            {supplier.observacoes && (
              <div className="md:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
                  Observações Operacionais
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-line">{supplier.observacoes}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'produtos' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Catálogo de Produtos Fornecidos</h3>
                <p className="text-xs text-slate-500">Produtos associados e histórico de custos</p>
              </div>
              {hasPermission('SUPPLIERS_EDIT') && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Vincular Produto
                </button>
              )}
            </div>

            {produtos_fornecidos.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Nenhum produto associado a este fornecedor ainda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Produto</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Cód. Fornecedor</th>
                      <th className="py-3 px-4 text-right">Último Custo</th>
                      <th className="py-3 px-4 text-right">Custo Médio</th>
                      <th className="py-3 px-4 text-center">Lead Time</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {produtos_fornecidos.map((pf) => (
                      <tr key={pf.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-semibold text-slate-900">{pf.produto_nome}</td>
                        <td className="py-3 px-4 font-mono text-xs">{pf.produto_sku}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">
                          {pf.supplier_product_code || '---'}
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          R$ {pf.last_cost.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-500">
                          R$ {pf.custo_medio.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center text-xs">
                          {pf.lead_time_days ? `${pf.lead_time_days} dias` : '---'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {hasPermission('SUPPLIERS_EDIT') && (
                            <button
                              onClick={() => handleUnlinkProduct(pf.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                              title="Remover vínculo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'compras' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Histórico de Pedidos de Compra</h3>
                <p className="text-xs text-slate-500">Todas as compras realizadas junto a este parceiro</p>
              </div>
            </div>

            {compras.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Nenhum pedido de compra registrado para este fornecedor.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Número</th>
                      <th className="py-3 px-4">Data do Pedido</th>
                      <th className="py-3 px-4">Previsão</th>
                      <th className="py-3 px-4 text-right">Valor Total</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {compras.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">{po.order_number}</td>
                        <td className="py-3 px-4 text-xs">
                          {new Date(po.order_date).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {po.expected_delivery_date
                            ? new Date(po.expected_delivery_date).toLocaleDateString('pt-BR')
                            : '---'}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-900">
                          R$ {po.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                            {po.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/compras/${po.id}`}
                            className="text-blue-600 hover:underline text-xs font-medium"
                          >
                            Ver Pedido
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Modal de Vincular Produto */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h3 className="font-semibold text-slate-800 text-base">Vincular Produto ao Fornecedor</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleLinkProduct} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Produto do Catálogo *
                  </label>
                  <select
                    required
                    value={modalForm.product_id}
                    onChange={(e) => setModalForm({ ...modalForm, product_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Selecione o produto...</option>
                    {allProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} (SKU: {p.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Cód. no Fornecedor
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: REF-99"
                      value={modalForm.supplier_product_code}
                      onChange={(e) => setModalForm({ ...modalForm, supplier_product_code: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Custo Padrão (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={modalForm.default_cost}
                      onChange={(e) => setModalForm({ ...modalForm, default_cost: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Lead Time (Dias)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Prazo entrega"
                      value={modalForm.lead_time_days}
                      onChange={(e) => setModalForm({ ...modalForm, lead_time_days: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Qtd Mínima de Compra
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={modalForm.minimum_purchase_quantity}
                      onChange={(e) => setModalForm({ ...modalForm, minimum_purchase_quantity: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"
                  >
                    {modalLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Salvar Vínculo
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

export default function FornecedorDetalhePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <SupplierDetailContent />
    </Suspense>
  );
}
