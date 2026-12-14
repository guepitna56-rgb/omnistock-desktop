'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { 
  Lock, 
  Mail, 
  ArrowRight, 
  ArrowLeft,
  AlertCircle, 
  Eye, 
  EyeOff, 
  ShieldAlert, 
  Building2, 
  Smartphone, 
  DollarSign, 
  Zap,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trialExpired, setTrialExpired] = useState(false);
  const [showFirstAccessPopup, setShowFirstAccessPopup] = useState(false);
  const [isDefaultCreds, setIsDefaultCreds] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/first-access-status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const flag = Boolean(data?.isDefaultCredentials);
        setIsDefaultCreds(flag);
        if (flag) {
          setShowFirstAccessPopup(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dismissFirstAccessPopup = () => {
    setShowFirstAccessPopup(false);
  };

  const handleFillAndLogin = () => {
    const defaultEmail = 'admin@distribuidora.com.br';
    const defaultPass = 'admin123';
    setEmail(defaultEmail);
    setSenha(defaultPass);
    setShowFirstAccessPopup(false);
    executeLogin(defaultEmail, defaultPass);
  };

  // Carrega e-mail lembrado do localStorage
  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem('omnistock_saved_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } catch {
      // Ignora erro de storage restrito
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
        localStorage.setItem('omnistock_saved_email', targetEmail);
      }
    } catch {
      // Ignora erro
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail.trim().toLowerCase(), senha: targetPass.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.trial_expired) {
          setTrialExpired(true);
        }
        setError(data.error || 'Credenciais inválidas. Verifique seu e-mail e senha.');
        return;
      }

      // Redireciona de acordo com o perfil e dashboard especializada
      let targetRoute = '/dashboard';
      if (data.user?.perfil === 'SUPER_ADMIN' || data.user?.is_super_admin) {
        targetRoute = '/admin';
      } else if (data.user?.perfil === 'FINANCEIRO') {
        targetRoute = '/financeiro/dashboard';
      } else if (data.user?.perfil === 'VENDEDOR') {
        targetRoute = '/vendas/dashboard';
      } else if (data.user?.perfil === 'OPERADOR' || data.user?.perfil === 'ESTOQUISTA' || data.user?.perfil === 'CONFERENTE') {
        targetRoute = '/operacao/dashboard';
      } else if (data.user?.perfil === 'EXPEDICAO' || data.user?.perfil === 'MOTORISTA') {
        targetRoute = '/logistica/dashboard';
      } else if (data.user?.perfil === 'ADMIN' || data.user?.perfil === 'GESTOR') {
        targetRoute = '/dashboard';
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('omnistock_demo_mode');
      }

      // Pequena pausa para garantir persistência do cookie antes da navegação
      await new Promise((r) => setTimeout(r, 120));
      window.location.href = targetRoute;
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
    <div className="h-screen max-h-screen overflow-hidden bg-[#081320] text-slate-100 flex flex-col justify-between p-3 sm:p-5 md:p-6 font-sans selection:bg-[#FF5F15] selection:text-white relative">
      {/* Background Decorativo com Brilhos Suaves */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] h-[320px] bg-gradient-to-b from-[#FF5F15]/10 via-[#0F2847]/15 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-[#FF5F15]/10 rounded-full blur-3xl pointer-events-none" />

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
          <div className="select-none">
            <OmniStockLogo variant="full" theme="dark" size="xs" />
          </div>
        </div>
      </div>

      {/* Card Split-Screen Moderno (Zero Scroll) */}
      <div className="w-full max-w-4xl max-h-[580px] h-full mx-auto rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800 bg-[#0B1B2D]/95 shadow-2xl flex flex-col md:flex-row relative z-10 ring-1 ring-white/5 my-auto">
        
        {/* COLUNA ESQUERDA: Identificação Visual com Fotografia Contextual */}
        <div className="hidden md:flex md:w-5/12 relative overflow-hidden flex-col justify-between p-6 text-white border-r border-slate-800/80">
          {/* Imagem de Fundo de Alta Resolução */}
          <div className="absolute inset-0 z-0">
            <Image
              src="/login/login-operacional.jpg"
              alt="Gestão de Operações e Armazém OmniStock"
              fill
              priority
              className="object-cover object-center filter brightness-[0.78] contrast-[1.05]"
            />
            {/* Gradiente de Fusão para Legibilidade */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#081320] via-[#0B1B2D]/50 to-[#081320]/70" />
            <div className="absolute inset-0 bg-[#FF5F15]/10 mix-blend-overlay" />
          </div>

          {/* Topo da Imagem: Badge do Portal */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/60 backdrop-blur-md text-[#FF7A38] border border-orange-500/30">
              <Building2 className="w-3.5 h-3.5 text-[#FF5F15]" />
              <span>Portal Operacional</span>
            </span>
            <span className="text-[10px] text-slate-300 font-mono bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
              WMS & Estoque
            </span>
          </div>

          {/* Rodapé da Imagem: Proposta de Valor e Cargo */}
          <div className="relative z-10 space-y-2">
            <div className="p-3.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 block mb-1">
                Liderança de Armazém & Operações
              </span>
              <p className="text-xs text-slate-200 leading-snug font-medium">
                Controle físico de saldo, compras, pedidos comerciais e expedição integrados sem movimentações fantasmas.
              </p>
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Confiabilidade Física
                </span>
                <span>Auditável</span>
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
                <span className="px-2.5 py-1 rounded-md font-bold bg-[#FF5F15] text-white">
                  Operacional
                </span>
                <Link
                  href="/login/financeiro"
                  className="px-2.5 py-1 rounded-md text-slate-400 hover:text-emerald-400 transition"
                >
                  Financeiro
                </Link>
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
                <span>Acesso Operacional</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF5F15]/10 text-[#FF7A38] border border-[#FF5F15]/20">
                  Distribuidora
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Digite suas credenciais corporativas para entrar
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
                    <span className="text-[10px] text-rose-300">Renovar avaliação?</span>
                    <Link
                      href="https://wa.me/5511999999999?text=Ol%C3%A1!%20Meu%20per%C3%ADodo%20de%20testes%20no%20OmniStock%20expirou%20e%20gostaria%20de%20ativar%20meu%20plano."
                      target="_blank"
                      className="px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-white text-[10px] font-bold transition"
                    >
                      Falar com Suporte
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
                  E-mail corporativo
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    placeholder="usuario@distribuidora.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-[#FF5F15] focus:ring-1 focus:ring-[#FF5F15] placeholder-slate-600 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Senha
                  </label>
                  <Link
                    href="/recuperar-acesso"
                    className="text-[10px] text-[#FF7A38] hover:text-[#FF5F15] font-medium transition"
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
                    className="w-full pl-9 pr-9 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-[#FF5F15] focus:ring-1 focus:ring-[#FF5F15] placeholder-slate-600 transition"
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
                    className="w-3.5 h-3.5 rounded border-slate-800 bg-slate-950 text-[#FF5F15] focus:ring-[#FF5F15] focus:ring-offset-0 cursor-pointer"
                  />
                  <span>Lembrar meu e-mail</span>
                </label>

                <span 
                  className="text-[10px] text-slate-400 select-none"
                  title="Banco de Dados Local"
                >
                  Conexão segura local
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold text-xs shadow-md shadow-orange-500/20 transition disabled:opacity-50 flex items-center justify-center space-x-1.5 mt-2 cursor-pointer"
              >
                <span>{loading ? 'Autenticando...' : 'Entrar no Sistema'}</span>
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>
          </div>

          {isDefaultCreds && (
            <div className="pt-2 border-t border-slate-800/80 text-center">
              <button
                type="button"
                onClick={() => setShowFirstAccessPopup(true)}
                className="text-[11px] font-semibold text-slate-400 hover:text-[#FF7A38] transition"
              >
                Primeiro acesso? Ver instruções de senha inicial
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Pop-up de Senha Inicial (Desktop) */}
      {showFirstAccessPopup && isDefaultCreds && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-[#FF7A38]">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base">Primeiro Acesso — OmniStock Desktop</h3>
                <p className="text-xs text-slate-400">Configuração inicial do sistema local</p>
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
              <p className="text-slate-300">
                Para entrar pela primeira vez, utilize os dados padrão de administrador:
              </p>
              <div className="font-mono bg-slate-900 p-2.5 rounded-lg border border-slate-800 space-y-1">
                <div><span className="text-slate-400">E-mail:</span> <span className="text-emerald-400">admin@distribuidora.com.br</span></div>
                <div><span className="text-slate-400">Senha inicial:</span> <span className="text-emerald-400">admin123</span></div>
              </div>
              <p className="text-amber-300/90 pt-1">
                Por segurança, altere seu e-mail e senha após entrar em <strong>Configurações &gt; Conta e Segurança</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={dismissFirstAccessPopup}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl text-sm transition"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handleFillAndLogin}
                className="flex-1 py-2.5 bg-[#FF7A38] hover:bg-[#FF5F15] text-white font-bold rounded-xl text-sm transition"
              >
                Preencher e entrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
