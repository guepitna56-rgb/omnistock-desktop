'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Users, 
  ArrowLeft, 
  Building2, 
  MapPin, 
  Plus, 
  Trash2, 
  CreditCard, 
  ShoppingBag, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  XCircle,
  Save,
  Clock
} from 'lucide-react';

interface Address {
  id: string;
  type: 'PRINCIPAL' | 'ENTREGA' | 'COBRANCA' | 'OUTRO';
  is_default: boolean;
  recipient_name?: string;
  zip_code: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  reference?: string;
}

interface OrderSummary {
  id: string;
  order_number: string;
  order_date: string;
  status: string;
  total: number;
}

interface CustomerDetails {
  id: string;
  code: string;
  name: string;
  trade_name?: string;
  document_type: string;
  document: string;
  state_registration?: string;
  email: string;
  phone: string;
  mobile?: string;
  status: 'ATIVO' | 'INATIVO' | 'BLOQUEADO';
  credit_limit?: number;
  payment_terms?: string;
  notes?: string;
  assigned_seller?: { id: string; nome: string; email: string } | null;
  addresses: Address[];
  recent_orders: OrderSummary[];
}

function ClienteDetalhesContent() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [customer, setCustomer] = useState<CustomerDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dados' | 'enderecos' | 'pedidos'>('dados');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal Novo Endereço
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [newAddrType, setNewAddrType] = useState<'ENTREGA' | 'COBRANCA' | 'PRINCIPAL' | 'OUTRO'>('ENTREGA');
  const [newAddrIsDefault, setNewAddrIsDefault] = useState(false);
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrNumber, setNewAddrNumber] = useState('');
  const [newAddrComplement, setNewAddrComplement] = useState('');
  const [newAddrNeighborhood, setNewAddrNeighborhood] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrZip, setNewAddrZip] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  // Status Change
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchCustomer = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/clientes/${id}`);
      if (res.ok) {
        const data = await res.json();
        setCustomer(data.customer);
      } else {
        setMsg({ type: 'error', text: 'Cliente não encontrado' });
      }
    } catch (err: any) {
      setMsg({ type: 'error', text: 'Erro ao carregar dados do cliente' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomer();
  }, [id]);

  const handleStatusChange = async (newStatus: 'ATIVO' | 'INATIVO' | 'BLOQUEADO') => {
    try {
      setUpdatingStatus(true);
      const res = await fetch(`/api/clientes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setMsg({ type: 'success', text: `Status atualizado para ${newStatus}` });
        fetchCustomer();
      } else {
        const d = await res.json();
        setMsg({ type: 'error', text: d.error || 'Erro ao alterar status' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Erro ao atualizar status' });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrStreet.trim() || !newAddrCity.trim()) {
      alert('Rua e Cidade são obrigatórios');
      return;
    }

    try {
      setSavingAddr(true);
      const res = await fetch(`/api/clientes/${id}/enderecos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: newAddrType,
          is_default: newAddrIsDefault,
          street: newAddrStreet,
          number: newAddrNumber || 'S/N',
          complement: newAddrComplement || undefined,
          neighborhood: newAddrNeighborhood,
          city: newAddrCity,
          state: newAddrState.toUpperCase(),
          zip_code: newAddrZip,
        }),
      });

      if (res.ok) {
        setShowAddressModal(false);
        setNewAddrStreet('');
        setNewAddrNumber('');
        setNewAddrComplement('');
        setNewAddrNeighborhood('');
        setNewAddrCity('');
        setNewAddrState('');
        setNewAddrZip('');
        setMsg({ type: 'success', text: 'Endereço adicionado com sucesso!' });
        fetchCustomer();
      } else {
        const d = await res.json();
        alert(d.error || 'Erro ao salvar endereço');
      }
    } catch (err: any) {
      alert('Erro ao cadastrar endereço');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!confirm('Deseja realmente remover este endereço?')) return;
    try {
      const res = await fetch(`/api/clientes/${id}/enderecos/${addrId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setMsg({ type: 'success', text: 'Endereço removido' });
        fetchCustomer();
      } else {
        const d = await res.json();
        alert(d.error || 'Erro ao remover endereço');
      }
    } catch {
      alert('Erro ao excluir endereço');
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Carregando detalhes do cliente...
      </div>
    );
  }

  if (!customer) {
    return (
      <AppLayout requiredPermission="CUSTOMERS_VIEW">
        <div className="p-12 text-center text-slate-400 space-y-3">
          <Users className="w-9 h-9 text-slate-600 mx-auto" />
          <p className="text-base text-slate-300">Cliente não localizado</p>
          <Link href="/clientes" className="inline-block text-blue-400 text-sm hover:underline">
            Voltar para listagem
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout requiredPermission="CUSTOMERS_VIEW">
      <div className="space-y-3.5">
        {/* Topo / Barra de Retorno e Status */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/clientes"
              className="p-2 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 shadow-xs transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-blue-700 font-bold text-xs bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                  {customer.code}
                </span>
                <h1 className="text-lg font-bold text-slate-900">{customer.name}</h1>
              </div>
              {customer.trade_name && (
                <p className="text-slate-500 text-sm mt-0.5">Nome Fantasia: {customer.trade_name}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => handleStatusChange('ATIVO')}
                disabled={updatingStatus || customer.status === 'ATIVO'}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  customer.status === 'ATIVO'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ativo
              </button>
              <button
                onClick={() => handleStatusChange('BLOQUEADO')}
                disabled={updatingStatus || customer.status === 'BLOQUEADO'}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  customer.status === 'BLOQUEADO'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bloqueado
              </button>
              <button
                onClick={() => handleStatusChange('INATIVO')}
                disabled={updatingStatus || customer.status === 'INATIVO'}
                className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  customer.status === 'INATIVO'
                    ? 'bg-slate-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inativo
              </button>
            </div>

            <Link
              href={`/vendas/novo?cliente=${customer.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Novo Pedido
            </Link>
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
            {msg.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" /> : <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />}
            <span>{msg.text}</span>
          </div>
        )}

        {/* Abas */}
        <div className="border-b border-slate-200 flex gap-4">
          <button
            onClick={() => setActiveTab('dados')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'dados'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Dados Cadastrais & Comercial
          </button>
          <button
            onClick={() => setActiveTab('enderecos')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'enderecos'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Endereços ({customer.addresses.length})
          </button>
          <button
            onClick={() => setActiveTab('pedidos')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'pedidos'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Pedidos de Venda ({customer.recent_orders.length})
          </button>
        </div>

        {/* Conteúdo Aba 1: Dados Cadastrais */}
        {activeTab === 'dados' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Informações Gerais
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-500 text-xs block">Tipo de Documento:</span>
                  <span className="text-slate-900 font-medium">{customer.document_type}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Número do Documento:</span>
                  <span className="text-slate-900 font-mono font-medium">{customer.document}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Inscrição Estadual:</span>
                  <span className="text-slate-900">{customer.state_registration || 'Não informada / Isento'}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">E-mail:</span>
                  <span className="text-slate-900">{customer.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Telefone:</span>
                  <span className="text-slate-900">{customer.phone}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Celular / WhatsApp:</span>
                  <span className="text-slate-900">{customer.mobile || '---'}</span>
                </div>
              </div>

              {customer.notes && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-500 text-xs block mb-1">Observações Operacionais:</span>
                  <p className="text-slate-700 text-sm bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {customer.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-4 shadow-xs">
              <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-purple-600" />
                Parâmetros Comerciais
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-slate-500 text-xs block">Vendedor Responsável:</span>
                  <span className="text-slate-900 font-medium">
                    {customer.assigned_seller ? customer.assigned_seller.nome : 'Carteira Geral (Sem vendedor fixo)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Limite de Crédito Aprovado:</span>
                  <span className="text-emerald-600 font-bold text-lg font-mono">
                    {customer.credit_limit !== undefined
                      ? `R$ ${customer.credit_limit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                      : 'Ilimitado / Não configurado'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Condição de Pagamento Padrão:</span>
                  <span className="text-slate-900">{customer.payment_terms || 'À Vista / Padrão'}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Conteúdo Aba 2: Múltiplos Endereços */}
        {activeTab === 'enderecos' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-slate-500 text-sm">
                Endereços cadastrados para este cliente (entrega, faturamento e cobrança).
              </p>
              <button
                onClick={() => setShowAddressModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Adicionar Endereço
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customer.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 relative space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {addr.type}
                      </span>
                      {addr.is_default && (
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700">
                          Padrão
                        </span>
                      )}
                    </div>

                    {customer.addresses.length > 1 && (
                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                        title="Excluir endereço"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="text-sm text-slate-900">
                    <p className="font-medium">{addr.street}, {addr.number}</p>
                    {addr.complement && <p className="text-xs text-slate-500">{addr.complement}</p>}
                    <p className="text-xs text-slate-500 mt-1">
                      {addr.neighborhood} — {addr.city} / {addr.state}
                    </p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">CEP: {addr.zip_code}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Adicionar Endereço */}
            {showAddressModal && (
              <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-3.5 space-y-4 shadow-xl">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <h3 className="text-lg font-bold text-slate-900">Novo Endereço</h3>
                    <button onClick={() => setShowAddressModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                      ✕
                    </button>
                  </div>

                  <form onSubmit={handleAddAddress} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
                        <select
                          value={newAddrType}
                          onChange={(e) => setNewAddrType(e.target.value as any)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        >
                          <option value="ENTREGA">Entrega</option>
                          <option value="COBRANCA">Cobrança</option>
                          <option value="PRINCIPAL">Principal</option>
                          <option value="OUTRO">Outro</option>
                        </select>
                      </div>

                      <div className="flex items-center pt-5">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newAddrIsDefault}
                            onChange={(e) => setNewAddrIsDefault(e.target.checked)}
                            className="rounded bg-white border-slate-300 text-blue-600"
                          />
                          Definir como padrão
                        </label>
                      </div>

                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">Rua / Logradouro *</label>
                        <input
                          type="text"
                          required
                          value={newAddrStreet}
                          onChange={(e) => setNewAddrStreet(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Número</label>
                        <input
                          type="text"
                          placeholder="123"
                          value={newAddrNumber}
                          onChange={(e) => setNewAddrNumber(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Complemento</label>
                        <input
                          type="text"
                          placeholder="Galpão 2"
                          value={newAddrComplement}
                          onChange={(e) => setNewAddrComplement(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Bairro</label>
                        <input
                          type="text"
                          value={newAddrNeighborhood}
                          onChange={(e) => setNewAddrNeighborhood(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Cidade *</label>
                        <input
                          type="text"
                          required
                          value={newAddrCity}
                          onChange={(e) => setNewAddrCity(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">UF (Estado)</label>
                        <input
                          type="text"
                          maxLength={2}
                          placeholder="SP"
                          value={newAddrState}
                          onChange={(e) => setNewAddrState(e.target.value.toUpperCase())}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">CEP</label>
                        <input
                          type="text"
                          placeholder="00000-000"
                          value={newAddrZip}
                          onChange={(e) => setNewAddrZip(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setShowAddressModal(false)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={savingAddr}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {savingAddr ? 'Salvando...' : 'Adicionar'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Conteúdo Aba 3: Histórico de Pedidos */}
        {activeTab === 'pedidos' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            {customer.recent_orders.length === 0 ? (
              <div className="p-4 text-center text-slate-500">
                <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm">Nenhum pedido de venda registrado para este cliente ainda.</p>
                <Link
                  href={`/vendas/novo?cliente=${customer.id}`}
                  className="inline-block mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
                >
                  Emitir Primeiro Pedido
                </Link>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 font-semibold uppercase">
                    <th className="py-3 px-4">Número</th>
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Valor Total</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customer.recent_orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-blue-600">{ord.order_number}</td>
                      <td className="py-3 px-4 text-slate-500 text-xs">{ord.order_date}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-700">
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        R$ {ord.total.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/vendas/${ord.id}`}
                          className="text-xs text-blue-600 hover:underline font-medium"
                        >
                          Visualizar Pedido
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function ClienteDetalhesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Carregando detalhes do cliente...
        </div>
      }
    >
      <ClienteDetalhesContent />
    </Suspense>
  );
}
