'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Boxes, 
  Smartphone, 
  User, 
  LogOut, 
  ShieldCheck, 
  RefreshCw,
  QrCode
} from 'lucide-react';
import { OmniStockLogo } from '@/components/common/OmniStockLogo';
import { MobileInventoryCard } from '@/components/mobile/MobileInventoryCard';

export default function MobileDedicatedInventoryPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [org, setOrg] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.replace('/login');
          return;
        }
        const data = await res.json();
        setUser(data.user);
        setOrg(data.organization);
      } catch {
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchSession();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#081320] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#FF5F15] border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-300 font-bold text-xs">Carregando Inventário Mobile...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#081320] text-slate-100 pb-12 selection:bg-[#FF5F15] selection:text-white">
      {/* Topo / Barra de Navegação Mobile */}
      <header className="sticky top-0 z-40 bg-[#081320]/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link
              href="/operador"
              className="p-2 -ml-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Voltar ao Hub do Operador"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <OmniStockLogo size="sm" variant="icon" theme="dark" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-[#FF7A38] uppercase tracking-wider block">
                {org?.nome_fantasia || 'OmniStock'}
              </span>
              <span className="text-xs font-bold text-white block -mt-0.5">
                {user?.nome || 'Operador'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/estoque/confiabilidade"
              className="p-2 rounded-xl bg-slate-800/80 text-blue-400 hover:text-blue-300 border border-slate-700/60"
              title="Ver Central de Confiabilidade Web"
            >
              <ShieldCheck className="w-4 h-4" />
            </Link>
            <Link
              href="/operador"
              className="px-2.5 py-1.5 rounded-xl bg-[#FF5F15]/15 border border-[#FF5F15]/30 text-[#FF7A38] text-[11px] font-bold"
            >
              Hub Geral
            </Link>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-md mx-auto p-4 space-y-4">
        <MobileInventoryCard />
      </main>
    </div>
  );
}
