'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { 
  Smartphone, 
  Lock, 
  Mail, 
  ArrowRight, 
  ArrowLeft,
  Sparkles, 
  AlertCircle, 
  Delete, 
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Building2,
  CheckCircle2,
  Zap
} from 'lucide-react';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';
import { mobileFeedback } from '@/lib/mobile/audio';

export default function MobileOperatorLoginPage() {
  const router = useRouter();
  const [loginMethod, setLoginMethod] = useState<'email' | 'pin'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manipulação do teclado numérico touch para PIN
  function handlePinPress(digit: string) {
    if (pin.length < 6) {
      const nextPin = pin + digit;
      setPin(nextPin);
      mobileFeedback.playSuccess();
    }
  }

  function handlePinDelete() {
    setPin(prev => prev.slice(0, -1));
  }

  async function handleLogin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: any = {};
      if (loginMethod === 'pin') {
        if (!email.trim() || !pin.trim()) {
          setError('Informe seu e-mail/matrícula e o PIN');
          setLoading(false);
          mobileFeedback.playError();
          return;
        }
        payload.email = email.trim();
        payload.pin = pin.trim();
        payload.senha = pin.trim();
      } else {
        if (!email.trim() || !password.trim()) {
          setError('Informe seu e-mail e senha');
          setLoading(false);
          mobileFeedback.playError();
          return;
        }
        payload.email = email.trim();
        payload.senha = password.trim();
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Credenciais de operador inválidas');
      }

      mobileFeedback.playSuccess();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('omnistock_demo_mode');
      }
      await new Promise(r => setTimeout(r, 120));
      window.location.href = '/operador';
    } catch (err: any) {
      mobileFeedback.playError();
      setError(err?.message || 'Falha na autenticação do operador');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-[#081320] text-slate-100 flex flex-col justify-between p-3 sm:p-5 md:p-6 font-sans selection:bg-[#FF5F15] selection:text-white relative">
      {/* Background Decorativo */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] h-[320px] bg-gradient-to-b from-blue-500/10 via-[#0F2847]/15 to-transparent blur-3xl pointer-events-none" />

      {/* Top Header com Botões Voltar Proeminentes */}
      <div className="max-w-4xl w-full mx-auto flex items-center justify-between pb-3 relative z-20">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:text-white transition shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Início</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 transition"
          >
            <span>Portal Operacional</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/" title="Voltar à Página Inicial">
            <OmniStockLogo variant="full" theme="dark" size="xs" />
          </Link>
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold">
            <Smartphone className="w-3 h-3" />
            <span>Modo Coletor</span>
          </div>
        </div>
      </div>

      {/* Card Split-Screen Moderno (Zero Scroll) */}
      <div className="w-full max-w-4xl max-h-[580px] h-full mx-auto rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800 bg-[#0B1B2D]/95 shadow-2xl flex flex-col md:flex-row relative z-10 ring-1 ring-white/5 my-auto">
        
        {/* COLUNA ESQUERDA: Identificação com Foto do Operador */}
        <div className="hidden md:flex md:w-5/12 relative overflow-hidden flex-col justify-between p-6 text-white border-r border-slate-800/80">
          <div className="absolute inset-0 z-0">
            <Image
              src="/login/login-operador.jpg"
              alt="Operador de Armazém e Coletor WMS OmniStock"
              fill
              priority
              className="object-cover object-center filter brightness-[0.80] contrast-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#081320] via-[#0B1B2D]/55 to-[#081320]/70" />
            <div className="absolute inset-0 bg-blue-500/10 mix-blend-overlay" />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/60 backdrop-blur-md text-blue-400 border border-blue-500/30">
              <Smartphone className="w-3.5 h-3.5 text-blue-400" />
              <span>Chão de Fábrica</span>
            </span>
            <span className="text-[10px] text-slate-300 font-mono bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
              Coletor & Bipagem
            </span>
          </div>

          <div className="relative z-10 space-y-2">
            <div className="p-3.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block mb-1">
                Operador de Separação & WMS
              </span>
              <p className="text-xs text-slate-200 leading-snug font-medium">
                Separação guiada por leitor de código de barras, conferência de volumes e contagem de inventário pelo celular.
              </p>
              <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-blue-400" />
                  Operação Ágil
                </span>
                <span>Zero Papel</span>
              </div>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: Formulário com Alternador E-mail / PIN */}
        <div className="w-full md:w-7/12 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto md:overflow-hidden">
          <div>
            {/* Header com Alternador de Método */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                  <span>Login do Operador</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    WMS Mobile
                  </span>
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Acesse com seu e-mail corporativo ou PIN de 6 dígitos
                </p>
              </div>

              {/* Botões de Alternância E-mail / PIN */}
              <div className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => { setLoginMethod('email'); setError(null); }}
                  className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                    loginMethod === 'email' ? 'bg-[#FF5F15] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Senha
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMethod('pin'); setError(null); }}
                  className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                    loginMethod === 'pin' ? 'bg-[#FF5F15] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  PIN
                </button>
              </div>
            </div>

            {/* Mensagem de Erro */}
            {error && (
              <div className="mt-3 mb-2 p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-start gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* MODO 1: E-MAIL E SENHA */}
            {loginMethod === 'email' ? (
              <form onSubmit={handleLogin} className="space-y-3 mt-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    E-mail ou Matrícula do Operador
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      placeholder="operador@distribuidora.com.br"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-[#FF5F15] focus:ring-1 focus:ring-[#FF5F15] placeholder-slate-600 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Senha de Acesso
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-9 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-[#FF5F15] focus:ring-1 focus:ring-[#FF5F15] placeholder-slate-600 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300 focus:outline-hidden cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold text-xs shadow-md shadow-orange-500/20 transition disabled:opacity-50 flex items-center justify-center space-x-1.5 mt-2 cursor-pointer"
                >
                  <span>{loading ? 'Validando...' : 'Entrar no Terminal'}</span>
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </form>
            ) : (
              /* MODO 2: NÚMERO PIN TOUCH */
              <div className="mt-3 space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    E-mail do Operador
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="operador@distribuidora.com.br"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-800 rounded-lg focus:outline-hidden focus:border-[#FF5F15] placeholder-slate-600"
                  />
                </div>

                {/* Mostrador de Dígitos PIN */}
                <div className="flex justify-center items-center gap-2 py-1.5">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      className={`w-7 h-8 rounded-lg border flex items-center justify-center text-sm font-bold transition-all ${
                        pin.length > idx 
                          ? 'border-[#FF5F15] bg-[#FF5F15]/20 text-white shadow-xs' 
                          : 'border-slate-800 bg-slate-950 text-slate-600'
                      }`}
                    >
                      {pin.length > idx ? '●' : ''}
                    </div>
                  ))}
                </div>

                {/* Teclado Numérico Compacto */}
                <div className="grid grid-cols-3 gap-1.5 max-w-[220px] mx-auto">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handlePinPress(digit)}
                      className="h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white font-bold text-sm transition active:scale-95 cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPin('')}
                    className="h-9 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-400 font-bold text-xs transition cursor-pointer"
                  >
                    Limpar
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePinPress('0')}
                    className="h-9 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white font-bold text-sm transition active:scale-95 cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handlePinDelete}
                    className="h-9 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-rose-400 flex items-center justify-center transition cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={loading || pin.length < 4}
                  onClick={() => handleLogin()}
                  className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-[#FF5F15] to-[#EA580C] hover:from-[#EA580C] text-white font-extrabold text-xs shadow-md shadow-orange-500/20 transition disabled:opacity-50 flex items-center justify-center space-x-1.5 mt-1 cursor-pointer"
                >
                  <span>{loading ? 'Validando PIN...' : 'Acessar Coletor'}</span>
                  {!loading && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>

          {/* Rodapé: Link Limpo para o Ambiente de Demonstração */}
          <div className="pt-3 border-t border-slate-800/80 mt-2 space-y-1.5">
            <Link
              href="/demo"
              className="w-full py-1.5 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition flex items-center justify-between group"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-[11px] font-semibold">Quer testar o modo operador?</span>
              </div>
              <span className="text-[11px] font-bold text-blue-400 group-hover:translate-x-0.5 transition flex items-center gap-1">
                <span>Ambiente Demo</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </Link>

            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span>Precisa de suporte no galpão?</span>
              <Link href="/login" className="font-bold text-[#FF7A38] hover:text-[#FF5F15] transition">
                Portal Administrativo
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl w-full mx-auto text-center text-[10px] text-slate-600 relative z-20">
        OmniStock WMS Mobile • Separação, Conferência e Inventário
      </div>
    </div>
  );
}
