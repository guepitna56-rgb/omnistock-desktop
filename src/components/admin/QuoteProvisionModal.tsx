'use client';

import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Building2, 
  User, 
  Mail, 
  Lock, 
  Phone, 
  CheckCircle2, 
  Boxes, 
  Layers, 
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';
import { SaaSQuote } from '@/lib/db/types';

interface QuoteProvisionModalProps {
  quote: SaaSQuote | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any, message: string) => void;
}

function generateSecurePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let pass = '';
  for (let i = 0; i < 8; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Omni@${pass}`;
}

export default function QuoteProvisionModal({
  quote,
  isOpen,
  onClose,
  onSuccess,
}: QuoteProvisionModalProps) {
  const [adminNome, setAdminNome] = useState(
    quote?.client_trade_name || quote?.client_name || ''
  );
  const [adminEmail, setAdminEmail] = useState(quote?.client_email || '');
  const [adminPassword, setAdminPassword] = useState(() => generateSecurePassword());
  const [adminTelefone, setAdminTelefone] = useState(quote?.client_phone || '');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Success state with credentials
  const [provisionedData, setProvisionedData] = useState<any | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Synchronize when quote changes
  React.useEffect(() => {
    if (quote) {
      setAdminNome(quote.client_trade_name || quote.client_name || '');
      setAdminEmail(quote.client_email || '');
      setAdminTelefone(quote.client_phone || '');
      setAdminPassword(generateSecurePassword());
      setProvisionedData(null);
      setErrorMsg(null);
    }
  }, [quote]);

  if (!isOpen || !quote) return null;

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/saas/quotes/${quote.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_nome: adminNome.trim(),
          admin_email: adminEmail.trim(),
          admin_password: adminPassword,
          admin_telefone: adminTelefone.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao provisionar distribuidora');
      }

      setProvisionedData({
        ...data,
        password: adminPassword,
      });

      onSuccess(
        data,
        `Distribuidora "${data.tenant?.nome_fantasia || quote.client_name}" provisionada com sucesso!`
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao converter orçamento');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!provisionedData) return;
    const credText = `Acesso à Plataforma OmniStock:
Empresa: ${provisionedData.tenant?.nome_fantasia}
Link de Login: ${typeof window !== 'undefined' ? window.location.origin + '/login' : 'https://omnistock.com.br/login'}
E-mail: ${provisionedData.admin?.email}
Senha Inicial: ${provisionedData.password}`;

    navigator.clipboard.writeText(credText);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden ring-1 ring-white/10">
        
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                Aprovar & Provisionar Distribuidora
              </h2>
              <p className="text-xs text-slate-400">
                Converte a proposta {quote.quote_number} em distribuidora ativa e cria o acesso do administrador.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white text-xs">✕</button>
          </div>
        )}

        {/* Visualização de Sucesso após Provisionamento */}
        {provisionedData ? (
          <div className="p-6 space-y-5">
            <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-600/40 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto mb-2.5">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">
                Distribuidora Provisionada com Sucesso!
              </h3>
              <p className="text-xs text-emerald-300 mt-1">
                A conta tenant e o administrador geral foram ativados com os módulos acordados.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Distribuidora:</span>
                <span className="text-white font-bold">{provisionedData.tenant?.nome_fantasia}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>E-mail do Administrador:</span>
                <span className="text-indigo-400">{provisionedData.admin?.email}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Senha Provisória:</span>
                <span className="text-emerald-400">{provisionedData.password}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
              >
                {copiedCreds ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Credenciais Copiadas!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar Credenciais de Acesso</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          /* Formulário de Provisionamento */
          <form onSubmit={handleConvert} className="p-6 space-y-5">
            
            {/* Resumo dos Parâmetros do Orçamento */}
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400 font-semibold">Cliente Prospect:</span>
                <span className="text-white font-bold">{quote.client_trade_name || quote.client_name}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                <div>
                  <span className="text-slate-500 block">Capacidade SKUs</span>
                  <span className="font-mono font-bold text-indigo-400">{quote.skus_count.toLocaleString('pt-BR')}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Usuários</span>
                  <span className="font-mono font-bold text-white">{quote.users_count}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Módulos</span>
                  <span className="font-mono font-bold text-emerald-400">{quote.selected_modules.length} ativos</span>
                </div>
              </div>
            </div>

            {/* Credenciais do Administrador */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                Dados de Acesso do Administrador Geral
              </span>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Nome Completo do Administrador
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={adminNome}
                    onChange={(e) => setAdminNome(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  E-mail de Login
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Senha Provisória
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-100 font-mono focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Telefone de Contato
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={adminTelefone}
                      onChange={(e) => setAdminTelefone(e.target.value)}
                      className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-100 font-mono focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-semibold transition cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                <Building2 className="w-4 h-4" />
                <span>{submitting ? 'Provisionando...' : 'Aprovar & Provisionar Agora'}</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
