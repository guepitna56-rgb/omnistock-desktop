import { NextResponse } from 'next/server';
import { TenantService } from '@/lib/services/tenant-service';
import { assertSuperAdmin } from '@/lib/auth/session';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { org } = await assertSuperAdmin();
    const { tenantId } = await params;
    const organization_id = tenantId;
    const body = await req.json();

    if (!body.status) {
      return NextResponse.json({ error: 'Status é obrigatório' }, { status: 400 });
    }

    await TenantService.updateTenantStatus(tenantId, body.status);
    return NextResponse.json({ success: true, tenantId, status: body.status });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso restrito') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao atualizar status' }, { status });
  }
}
