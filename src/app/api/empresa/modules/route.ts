import { NextResponse } from 'next/server';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

const ALLOWED_MODULES = [
  'cadastros',
  'estoque',
  'compras',
  'vendas',
  'wms',
  'logistica',
  'financeiro',
  'relatorios',
] as const;

export async function GET() {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }
  const modules = Array.isArray(current.org?.modules) && current.org.modules.length > 0
    ? current.org.modules
    : [...ALLOWED_MODULES];
  return NextResponse.json({ modules });
}

export async function POST(req: Request) {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }
    if (current.user.perfil !== 'ADMIN') {
      return NextResponse.json({ error: 'Apenas administradores podem alterar os módulos ativos.' }, { status: 403 });
    }

    const body = await req.json();
    const rawModules = Array.isArray(body?.modules) ? body.modules : [];
    const sanitized = rawModules.filter((m: any) => ALLOWED_MODULES.includes(m));

    // Garante que cadastros e estoque permaneçam ativos para o funcionamento básico
    if (!sanitized.includes('estoque')) sanitized.push('estoque');
    if (!sanitized.includes('cadastros')) sanitized.push('cadastros');

    Database.updateOrganization(
      current.org.id,
      { modules: sanitized } as any,
      current.user.id,
      current.user.nome
    );

    return NextResponse.json({
      success: true,
      modules: sanitized,
      message: 'Módulos atualizados! O menu lateral foi ajustado.',
    });
  } catch (err) {
    console.error('Erro ao salvar módulos:', err);
    return NextResponse.json({ error: 'Erro interno ao atualizar módulos.' }, { status: 500 });
  }
}
