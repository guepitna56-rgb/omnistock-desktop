'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Building2, 
  Phone, 
  Mail, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Eye,
  FileText
} from 'lucide-react';

interface CustomerSummary {
  id: string;
  code: string;
  name: string;
  trade_name?: string;
  document_type: string;
  document: string;
  email: string;
  phone: string;
  status: 'ATIVO' | 'INATIVO' | 'BLOQUEADO';
  credit_limit?: number;
  assigned_seller_name?: string;
  total_orders: number;
  default_address?: {
    city: string;
    state: string;
    street: string;
    number: string;
  };
}

export default function ClientesPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const res = await fetch(`/api/clientes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
      }
    } catch (err) {
      console.error('Erro ao buscar clientes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCustomers();
  };

  const ativos = customers.filter((c) => c.status === 'ATIVO').length;
  const bloqueados = customers.filter((c) => c.status === 'BLOQUEADO').length;
  const inativos = customers.filter((c) => c.status === 'INATIVO').length;

  return (
    <AppLayout requiredPermission="CUSTOMERS_VIEW">
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-7 h-7 text-[#FF5F15]" />
              Gestão de Clientes
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Cadastro de clientes da distribuidora, limites de crédito e múltiplos endereços de entrega.
            </p>
          </div>
          <Link
            href="/clientes/novo"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold text-sm rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            Novo Cliente
          </Link>
        </div>

        {/* Indicadores Reais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total de Clientes</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{customers.length}</div>
            <span className="text-slate-500 text-xs mt-1 block">Cadastrados na empresa</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Clientes Ativos</span>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2">{ativos}</div>
            <span className="text-slate-500 text-xs mt-1 block">Aptos a comprar</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Bloqueados</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-800 mt-2">{bloqueados}</div>
            <span className="text-slate-500 text-xs mt-1 block">Compras travadas</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Inativos</span>
              <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                <XCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-700 mt-2">{inativos}</div>
            <span className="text-slate-500 text-xs mt-1 block">Cadastros inativados</span>
          </div>
        </div>

        {/* Barra de Filtros */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 shadow-xs">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por Razão Social, Fantasia, CNPJ/CPF, Código ou Cidade..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-lg border border-slate-200 transition-colors cursor-pointer"
            >
              Buscar
            </button>
          </form>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 text-slate-800 text-sm rounded-lg px-3 py-2 focus:outline-none focus:bg-white focus:border-[#FF5F15]"
            >
              <option value="all">Todos os Status</option>
              <option value="ATIVO">Ativos</option>
              <option value="BLOQUEADO">Bloqueados</option>
              <option value="INATIVO">Inativos</option>
            </select>
          </div>
        </div>

        {/* Tabela de Clientes */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <div className="w-8 h-8 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Carregando clientes...
            </div>
          ) : customers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <Users className="w-12 h-12 text-slate-400 mx-auto" />
              <p className="text-base font-semibold text-slate-800">Nenhum cliente encontrado</p>
              <p className="text-sm text-slate-500">Cadastre seu primeiro cliente ou ajuste os filtros da busca.</p>
              <Link
                href="/clientes/novo"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF5F15] hover:bg-[#EA580C] text-white text-sm font-bold rounded-lg transition-colors mt-2 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Cadastrar Cliente
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Código / Cliente</th>
                    <th className="py-3 px-4">Documento</th>
                    <th className="py-3 px-4">Cidade / UF</th>
                    <th className="py-3 px-4">Vendedor</th>
                    <th className="py-3 px-4">Pedidos</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-blue-600 font-bold">{c.code}</span>
                          {c.trade_name && <span>• {c.trade_name}</span>}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        <span className="text-slate-400 mr-1">{c.document_type}:</span>
                        {c.document}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs">
                        {c.default_address ? (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{c.default_address.city}/{c.default_address.state}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Não informado</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {c.assigned_seller_name || <span className="text-slate-400 italic">Geral</span>}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                        {c.total_orders} {c.total_orders === 1 ? 'pedido' : 'pedidos'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            c.status === 'ATIVO'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : c.status === 'BLOQUEADO'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/clientes/${c.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors border border-slate-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
