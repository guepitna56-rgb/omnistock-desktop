import { NextResponse } from 'next/server';
import { assertPermission } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';

export async function GET() {
  try {
    const { org } = await assertPermission('COMPANY_VIEW');
    return NextResponse.json({ organization: org });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}

export async function PUT(req: Request) {
  try {
    const { user, org } = await assertPermission('COMPANY_EDIT');
    const body = await req.json();

    const updated = Database.updateOrganization(
      org.id,
      {
        nome_fantasia: body.nome_fantasia?.trim(),
        razao_social: body.razao_social?.trim(),
        cnpj: body.cnpj?.trim(),
        email: body.email?.trim(),
        telefone: body.telefone?.trim(),
        logo: body.logo,
        endereco: body.endereco?.trim(),
        numero: body.numero?.trim(),
        complemento: body.complemento?.trim(),
        bairro: body.bairro?.trim(),
        cidade: body.cidade?.trim(),
        estado: body.estado?.trim(),
        cep: body.cep?.trim(),
      },
      user.id,
      user.nome
    );

    return NextResponse.json({ success: true, organization: updated });
  } catch (error: any) {
    const status = error.message.includes('Não autenticado') ? 401 : 403;
    return NextResponse.json({ error: error.message }, { status });
  }
}
