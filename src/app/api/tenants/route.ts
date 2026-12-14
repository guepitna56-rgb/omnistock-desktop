import { NextResponse } from 'next/server';
import { TenantService } from '@/lib/services/tenant-service';
import { assertSuperAdmin } from '@/lib/auth/session';

export async function GET() {
  try {
    const { org } = await assertSuperAdmin();
    const organization_id = org.id;
    const tenants = await TenantService.getAllTenants();
    const metrics = await TenantService.getSaaSMetrics();
    const plans = await TenantService.getPlans();
    return NextResponse.json({ tenants, metrics, plans, platform_org_id: organization_id });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message || 'Erro ao buscar tenants' }, { status });
  }
}

export async function POST(req: Request) {
  try {
    const { org } = await assertSuperAdmin();
    const organization_id = org.id;
    const body = await req.json();

    // Validações básicas de negócio
    if (!body.name || !body.cnpjOrCpf || !body.ownerEmail || !body.planId) {
      return NextResponse.json(
        { error: 'Campos obrigatórios ausentes: Razão Social, CNPJ/CPF, Email do Responsável e Plano são requeridos.' }, 
        { status: 400 }
      );
    }

    const scale = body.scale || (body.planId === 'starter' ? 'small' : 'large');
    
    // Configurações padrão conforme o porte da empresa / distribuidora
    const defaultSettings = {
      multiWarehouse: scale === 'large' || body.planId === 'enterprise',
      batchTracking: scale === 'large' || body.planId !== 'starter',
      locationsEnabled: scale === 'large',
      blindReceipt: scale === 'large',
      minStockAlert: true,
      maxProducts: body.planId === 'starter' ? 1000 : (body.planId === 'pro' ? 15000 : 100000),
      maxUsers: body.planId === 'starter' ? 3 : (body.planId === 'pro' ? 10 : 50),
      maxWarehouses: body.planId === 'starter' ? 1 : (body.planId === 'pro' ? 3 : 10),
      ...body.settings
    };

    const createdTenant = await TenantService.createTenant({
      name: body.name,
      tradeName: body.tradeName || body.name,
      cnpjOrCpf: body.cnpjOrCpf,
      slug: body.slug || body.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'),
      status: 'active',
      planId: body.planId,
      scale,
      settings: defaultSettings,
      ownerEmail: body.ownerEmail,
      ownerName: body.ownerName || 'Administrador',
      contactPhone: body.contactPhone || '',
      city: body.city || '',
      state: body.state || '',
    });

    return NextResponse.json(createdTenant, { status: 201 });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso restrito') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao criar tenant' }, { status });
  }
}
