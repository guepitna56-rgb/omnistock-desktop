'use client';

import React, { useState } from 'react';
import AppLayout, { useAuth } from '@/components/layout/AppLayout';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Truck, 
  ChevronLeft, 
  Save, 
  Loader2, 
  AlertCircle, 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  FileText 
} from 'lucide-react';

export default function NovoFornecedorPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    razao_social: '',
    nome_fantasia: '',
    cnpj_cpf: '',
    inscricao_estadual: '',
    codigo_interno: '',
    telefone: '',
    celular: '',
    email: '',
    site: '',
    contato_principal: '',
    observacoes: '',
    status: 'ATIVO',
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
    pais: 'Brasil',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.razao_social.trim()) {
      setError('A razão social é obrigatória.');
      return;
    }
    if (!formData.cnpj_cpf.trim()) {
      setError('O CNPJ/CPF é obrigatório.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/fornecedores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao cadastrar fornecedor');
      }

      const created = await res.json();
      router.push(`/fornecedores/${created.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout requiredPermission="SUPPLIERS_CREATE">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/fornecedores"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Truck className="w-6 h-6 text-blue-600" />
                Cadastrar Fornecedor
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Preencha os dados do fabricante ou distribuidor parceiro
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

        {/* Formulário Operacional */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Dados Cadastrais */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="w-4 h-4 text-slate-500" />
              Identificação Empresarial
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Razão Social *
                </label>
                <input
                  type="text"
                  name="razao_social"
                  required
                  placeholder="Ex: Indústria e Distribuição de Bebidas Ltda"
                  value={formData.razao_social}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nome Fantasia
                </label>
                <input
                  type="text"
                  name="nome_fantasia"
                  placeholder="Ex: Bebidas Brasil"
                  value={formData.nome_fantasia}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  CNPJ / CPF *
                </label>
                <input
                  type="text"
                  name="cnpj_cpf"
                  required
                  placeholder="00.000.000/0001-00"
                  value={formData.cnpj_cpf}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Inscrição Estadual (IE)
                </label>
                <input
                  type="text"
                  name="inscricao_estadual"
                  placeholder="Isento ou número estadual"
                  value={formData.inscricao_estadual}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Código Interno
                </label>
                <input
                  type="text"
                  name="codigo_interno"
                  placeholder="Ex: FORN-001"
                  value={formData.codigo_interno}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                />
              </div>
            </div>
          </div>

          {/* Comunicação e Contato */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Phone className="w-4 h-4 text-slate-500" />
              Contatos e Comunicação
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Telefone Principal
                </label>
                <input
                  type="text"
                  name="telefone"
                  placeholder="(00) 0000-0000"
                  value={formData.telefone}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Celular / WhatsApp
                </label>
                <input
                  type="text"
                  name="celular"
                  placeholder="(00) 90000-0000"
                  value={formData.celular}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Contato Principal
                </label>
                <input
                  type="text"
                  name="contato_principal"
                  placeholder="Nome do representante / gerente"
                  value={formData.contato_principal}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  E-mail Comercial
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="pedidos@fornecedor.com.br"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Website / Portal
                </label>
                <input
                  type="text"
                  name="site"
                  placeholder="www.fornecedor.com.br"
                  value={formData.site}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Endereço */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <MapPin className="w-4 h-4 text-slate-500" />
              Endereço Físico
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  CEP
                </label>
                <input
                  type="text"
                  name="cep"
                  placeholder="00000-000"
                  value={formData.cep}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Logradouro (Rua / Av)
                </label>
                <input
                  type="text"
                  name="logradouro"
                  placeholder="Ex: Rodovia Anhanguera, Km 100"
                  value={formData.logradouro}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Número
                </label>
                <input
                  type="text"
                  name="numero"
                  placeholder="S/N ou número"
                  value={formData.numero}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Bairro
                </label>
                <input
                  type="text"
                  name="bairro"
                  placeholder="Distrito Industrial"
                  value={formData.bairro}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Cidade
                </label>
                <input
                  type="text"
                  name="cidade"
                  placeholder="São Paulo"
                  value={formData.cidade}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Estado (UF)
                </label>
                <input
                  type="text"
                  name="estado"
                  maxLength={2}
                  placeholder="SP"
                  value={formData.estado}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                />
              </div>
            </div>
          </div>

          {/* Observações */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileText className="w-4 h-4 text-slate-500" />
              Observações Operacionais
            </h2>

            <div>
              <textarea
                name="observacoes"
                rows={3}
                placeholder="Condições comerciais gerais, prazos de entrega habituais, contatos de suporte..."
                value={formData.observacoes}
                onChange={handleChange}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-3">
            <Link
              href="/fornecedores"
              className="px-5 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg text-sm hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <Save className="w-4 h-4" />
              Salvar Fornecedor
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
