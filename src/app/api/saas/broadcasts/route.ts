import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { BroadcastType, User, Organization } from '@/lib/db/types';

async function checkSuperAdmin(): Promise<
  | { success: false; error: string; status: number }
  | { success: true; current: { user: User; org: Organization } }
> {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    return { success: false, error: 'Não autenticado', status: 401 };
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper) {
    return { success: false, error: 'Acesso restrito ao Super Administrador da plataforma SaaS', status: 403 };
  }
  return { success: true, current };
}

export async function GET(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get('activeOnly') === 'true';
    const targetPlan = searchParams.get('targetPlan') || undefined;

    const broadcasts = Database.getSaaSBroadcasts({ activeOnly, targetPlan });

    return NextResponse.json({
      success: true,
      broadcasts,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao listar comunicados' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = await checkSuperAdmin();
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await req.json();

    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: 'O título do comunicado é obrigatório' },
        { status: 400 }
      );
    }

    if (!body.message || !body.message.trim()) {
      return NextResponse.json(
        { error: 'A mensagem do comunicado é obrigatória' },
        { status: 400 }
      );
    }

    const validTypes: BroadcastType[] = ['INFO', 'WARNING', 'ALERT', 'PROMO'];
    const type: BroadcastType = validTypes.includes(body.type) ? body.type : 'INFO';

    const broadcast = Database.createSaaSBroadcast(
      {
        title: body.title.trim(),
        message: body.message.trim(),
        type,
        target_plans: Array.isArray(body.target_plans) ? body.target_plans : [],
        link_url: body.link_url?.trim() || undefined,
        link_text: body.link_text?.trim() || undefined,
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
        expires_at: body.expires_at || undefined,
      },
      auth.current.user
    );

    return NextResponse.json(
      {
        success: true,
        broadcast,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao criar comunicado' },
      { status: 500 }
    );
  }
}
