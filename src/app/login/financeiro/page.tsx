'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  DollarSign, 
  Lock, 
  Mail, 
  ArrowRight, 
  ArrowLeft,
  AlertCircle, 
  Shield, 
  Eye, 
  EyeOff, 
  ShieldAlert, 
  Building2, 
  Smartphone, 
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';

export default function LoginFinanceiroPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trialExpired, setTrialExpired] = useState(false);

  // Carrega e-mail lembrado do localStorage
  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem('omnistock_saved_fin_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } catch {
      // Ignora erro
    }
  }, []);

  // Monitoramento de Caps Lock
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockActive(e.getModifierState('CapsLock'));
    }
  };

  const executeLogin = async (targetEmail: string, targetPass: string) => {
    setError(null);
    setTrialExpired(false);
    setLoading(true);

    try {
      if (rememberMe) {
        localStorage.setItem('omnistock_saved_fin_email', targetEmail);
      }
    } catch {
      // Ignora erro
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail.trim(), senha: targetPass }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.trial_expired) {
          setTrialExpired(true);
        }
        setError(data.error || 'Credenciais de acesso financeiro inválidas.');
        return;
      }

      // Validação de Perfil do Financeiro
      if (data.user?.perfil !== 'FINANCEIRO' && data.user?.perfil !== 'ADMIN' && !data.user?.is_super_admin) {
        setError('Acesso negado: Este portal é restrito exclusivamente a administradores e gestores do departamento financeiro.');
        return;
      }

      // Pausa estratégica para flush de cookies no navegador
      if (typeof window !== 'undefined') {
        localStorage.removeItem('omnistock_demo_mode');
      }
      await new Promise((r) => setTimeout(r, 120));
      window.location.href = '/financeiro/dashboard';
    } catch {
      setError('Falha de conexão com o servidor. Verifique sua conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeLogin(email, senha);
  };

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-[#081320] text-slate-100 flex flex-col justify-between p-3 sm:p-5 md:p-6 font-sans selection:bg-emerald-500 selection:text-white relative">
      {/* Background Decorativo com Cores Oficiais e Emerald */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] h-[320px] bg-gradient-to-b from-emerald-500/10 via-[#0F2847]/15 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Grid Pattern Sutil */}
      <div 
        className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
          backgroundSize: '32px 32px'
        }}
      />

      {/* Top Header com Botões Voltar Proeminentes */}
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between pb-2 relative z-20">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Início</span>
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Test-Drive Demo</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/" title="Voltar à Página Inicial">
            <OmniStockLogo variant="full" theme="dark" size="xs" />
          </Link>
        </div>
      </div>

      {/* Card Split-Screen Moderno (Zero Scroll) */}
      <div className="w-full max-w-4xl max-h-[580px] h-full mx-auto rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800 bg-[#0B1B2D]/95 shadow-2xl flex flex-col md:flex-row relative z-10 ring-1 ring-white/5 my-auto">
        
        {/* COLUNA ESQUERDA: Identificação Visual com Fotografia Contextual */}
        <div className="hidden md:flex md:w-5/12 relative overflow-hidden flex-col justify-between p-6 text-white border-r border-slate-800/80">
          {/* Imagem de Fundo de Alta Resolução */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/login/login-financeiro.jpg"
              alt="Gestão Financeira e Faturamento OmniStock"
              fill
              priority
              className="object-cover object-center filter brightness-[0.80] contrast-[1.05]"
            />
            {/* Gradiente de Fusão para Legibilidade */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#081320] via-[#0B1B2D]/55 to-[#081320]/70" />
            <div className="absolute inset-0 bg-emerald-500/10 mix-blend-overlay" />
          </div>

          {/* Topo da Imagem: Badge do Portal */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/60 backdrop-blur-md text-emerald-400 border border-emerald-500/30">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Portal Financeiro</span>
            </span>
            <span className="text-[10px] text-slate-300 font-mono bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
              Controladoria
            </span>
          </div>

          {/* Rodapé da Imagem: Proposta de Valor e Cargo */}
          <div className="relative z-10 space-y-2">
            <div className="p-3.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                Faturamento & Fluxo de Caixa
              </span>
              <p className="text-xs text-slate-200 leading-snug font-medium">
                Contas a pagar e receber, conciliação e margens operacionais integradas diretamente com as saídas do armazém.
              </p>
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Previsibilidade Real
                </span>
                <span>Sem Retrabalho</span>
              </div>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: Formulário Limpo de Autenticação */}
        <div className="w-full md:w-7/12 p-5 sm:p-7 flex flex-col justify-between overflow-hidden">
          <div>
            {/* Navegação Entre Portais e Logo */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Link href="/" title="Voltar à Página Inicial" className="hover:opacity-90 transition">
                  <OmniStockLogo variant="full" theme="dark" size="sm" />
                </Link>
                <Link
                  href="/"
                  title="Voltar à Página Inicial"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white transition px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Início</span>
                </Link>
              </div>
              
              {/* Seletor Rápido de Portais */}
              <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] self-start sm:self-auto">
                <Link
                  href="/login"
                  className="px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition"
                >
                  Operacional
                </Link>
                <span className="px-2.5 py-1 rounded-md font-bold bg-emerald-600 text-white">
                  Financeiro
                </span>
                <Link
                  href="/operador/login"
                  className="px-2.5 py-1 rounded-md text-slate-400 hover:text-orange-400 transition"
                >
                  Coletor
                </Link>
              </div>
            </div>

            {/* Cabeçalho do Formulário */}
            <div className="mt-3.5 mb-3">
              <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Acesso Financeiro</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                  Controladoria
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Digite seu e-mail e senha de gestor financeiro
              </p>
            </div>

            {/* Mensagem de Erro */}
            {error && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs space-y-1.5 animate-fadeIn">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <div className="leading-snug font-medium text-[11px]">{error}</div>
                </div>
                {trialExpired && (
                  <div className="pt-1.5 border-t border-rose-800/60 flex items-center justify-between">
                    <span className="text-[10px] text-rose-300">Deseja ativar seu plano?</span>
                    <Link
                      href="https://wa.me/5511999999999?text=Ol%C3%A1!%20Meu%20per%C3%ADodo%20de%20testes%20no%20OmniStock%20expirou%20e%20gostaria%20de%20ativar%20meu%20plano."
                      target="_blank"
                      className="px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-white text-[10px] font-bold transition"
                    >
                      Falar com Comercial
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Alerta de Caps Lock Ativo */}
            {capsLockActive && (
              <div className="mb-2.5 p-2 rounded-lg bg-amber-950/60 border border-amber-800/80 text-amber-300 text-[11px] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>Atenção: Tecla <strong>Caps Lock</strong> ativada.</span>
              </div>
            )}

            {/* Formulário */}
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  E-mail corporativo financeiro
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    placeholder="financeiro@distribuidora.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 placeholder-slate-600 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Senha de acesso
                  </label>
                  <Link
                    href="/recuperar-acesso"
                    className="text-[10px] text-emerald-400 hover:text-emerald-300 font-medium transition"
                  >
                    Esqueceu?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onKeyUp={handleKeyUp}
                    className="w-full pl-9 pr-9 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 placeholder-slate-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300 focus:outline-hidden cursor-pointer"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Checkbox Lembrar */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-400 hover:text-slate-200">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"
                  />
                  <span>Lembrar meu e-mail</span>
                </label>

                <span className="text-[10px] text-slate-400">
                  Acesso Restrito
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition disabled:opacity-50 flex items-center justify-center space-x-1.5 mt-2 cursor-pointer"
              >
                <span>{loading ? 'Autenticando Módulo...' : 'Acessar Módulo Financeiro'}</span>
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>
          </div>

          {/* Rodapé: Link Limpo para o Ambiente de Demonstração */}
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <Link
              href="/demo"
              className="w-full py-1.5 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-semibold">Testar módulo financeiro demo?</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-400 group-hover:translate-x-0.5 transition flex items-center gap-1">
                <span>Acessar Demo</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </Link>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Equipe de expedição ou compras?</span>
              <Link href="/login" className="font-bold text-[#FF7A38] hover:text-[#FF5F15] transition">
                Portal Operacional
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
