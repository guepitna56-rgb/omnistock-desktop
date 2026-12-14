'use client';

import React, { useEffect, useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { 
  Truck, 
  Plus, 
  Search, 
  Filter, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  Edit, 
  Power, 
  Eye, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  ChevronLeft, 
  ChevronRight, 
  DollarSign,
  Package
} from 'lucide-react';

interface SupplierItem {
  id: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj_cpf: string;
  codigo_interno?: string;
  telefone?: string;
  celular?: string;
  email: string;
  cidade?: string;
  estado?: string;
  status: 'ATIVO' | 'INATIVO';
  quantidade_compras: number;
  valor_total_comprado: number;
  ultima_compra: string | null;
  created_at: string;
}

export default function FornecedoresPage() {
  const { hasPermission } = useAuth();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '10',
      });
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const res = await fetch(`/api/fornecedores?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar fornecedores');

      const data = await res.json();
      setSuppliers(data.suppliers || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.total || 0);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erro ao carregar lista de fornecedores' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchSuppliers();
  };

  const handleToggleStatus = async (id: string, razaoSocial: string, currentStatus: string) => {
    const actionName = currentStatus === 'ATIVO' ? 'inativar' : 'ativar';
    if (!confirm(`Deseja realmente ${actionName} o fornecedor "${razaoSocial}"?`)) return;

    try {
      const res = await fetch(`/api/fornecedores/${id}`, { method: 'PATCH' });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || `Erro ao ${actionName} fornecedor`);
      }
      setMessage({ type: 'success', text: `Fornecedor ${actionName === 'ativar' ? 'ativado' : 'inativado'} com sucesso!` });
      fetchSuppliers();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  return (
    <AppLayout requiredPermission="SUPPLIERS_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Truck className="w-7 h-7 text-blue-600" />
              Gestão de Fornecedores
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Cadastre e gerencie fabricantes, distribuidores e parceiros comerciais
            </p>
          </div>

          {hasPermission('SUPPLIERS_CREATE') && (
            <Link
              href="/fornecedores/novo"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Fornecedor
            </Link>
          )}
        </div>

        {/* Mensagens de feedback */}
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
            <button
              onClick={() => setMessage(null)}
              className="text-slate-400 hover:text-slate-600 text-xs font-semibold uppercase ml-4"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Barra de Filtros */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por razão social, fantasia, CNPJ, código ou e-mail..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium rounded-lg transition-colors"
            >
              Filtrar
            </button>
          </form>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Filter className="w-4 h-4 text-slate-400" />
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="all">Todos</option>
                <option value="ATIVO">Ativos</option>
                <option value="INATIVO">Inativos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabela de Fornecedores */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
              <p className="text-sm">Carregando fornecedores...</p>
            </div>
          ) : suppliers.length === 0 ? (
            <div className="p-12 text-center">
              <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">Nenhum fornecedor encontrado</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-sm mx-auto">
                {search || statusFilter !== 'all'
                  ? 'Nenhum fornecedor corresponde aos filtros aplicados.'
                  : 'Comece cadastrando seu primeiro fornecedor de mercadorias.'}
              </p>
              {hasPermission('SUPPLIERS_CREATE') && !search && statusFilter === 'all' && (
                <Link
                  href="/fornecedores/novo"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Cadastrar Primeiro Fornecedor
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-medium text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4">Fornecedor</th>
                    <th className="py-3.5 px-4">CNPJ / CPF</th>
                    <th className="py-3.5 px-4">Localidade</th>
                    <th className="py-3.5 px-4 text-center">Compras</th>
                    <th className="py-3.5 px-4 text-right">Total Comprado</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {suppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{sup.razao_social}</div>
                        {sup.nome_fantasia && sup.nome_fantasia !== sup.razao_social && (
                          <div className="text-xs text-slate-500">{sup.nome_fantasia}</div>
                        )}
                        {sup.codigo_interno && (
                          <span className="inline-block mt-0.5 text-[11px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            Cód: {sup.codigo_interno}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        {sup.cnpj_cpf}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {sup.cidade || sup.estado ? (
                          <div className="flex items-center gap-1 text-xs">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {sup.cidade ? `${sup.cidade}` : ''}
                              {sup.cidade && sup.estado ? ` - ${sup.estado}` : sup.estado}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">Não informado</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                        {sup.quantidade_compras}
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-900">
                        R$ {sup.valor_total_comprado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            sup.status === 'ATIVO'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {sup.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/fornecedores/${sup.id}`}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Visualizar detalhes e produtos"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          {hasPermission('SUPPLIERS_DISABLE') && (
                            <button
                              onClick={() => handleToggleStatus(sup.id, sup.razao_social, sup.status)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                sup.status === 'ATIVO'
                                  ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                  : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={sup.status === 'ATIVO' ? 'Inativar fornecedor' : 'Ativar fornecedor'}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginação */}
          {!loading && suppliers.length > 0 && (
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-sm">
              <span className="text-slate-500 text-xs">
                Total de <strong>{totalCount}</strong> fornecedores cadastrados
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-slate-600 px-2">
                  Página {page} de {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 border border-slate-300 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
