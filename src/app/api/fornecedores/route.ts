import { NextRequest, NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SUPPLIERS_VIEW', auth.user);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as any) || undefined;
    const cidade = searchParams.get('cidade') || undefined;
    const estado = searchParams.get('estado') || undefined;
    const sortBy = (searchParams.get('sortBy') as any) || undefined;
    const sortOrder = (searchParams.get('sortOrder') as any) || undefined;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const pageSize = searchParams.get('pageSize') ? Number(searchParams.get('pageSize')) : 10;

    const result = Database.getSuppliers(auth.org.id, {
      search,
      status,
      cidade,
      estado,
      sortBy,
      sortOrder,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao listar fornecedores' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('SUPPLIERS_CREATE', auth.user);

    const body = await req.json();
    const {
      razao_social,
      nome_fantasia,
      inscricao_estadual,
      codigo_interno,
      telefone,
      celular,
      email,
      site,
      contato_principal,
      observacoes,
      status,
      cep,
      logradouro,
      numero,
      complemento,
      bairro,
      cidade,
      estado,
      pais,
    } = body;
    const cnpj_cpf = body.cnpj_cpf || body.cnpj;

    const newSupplier = Database.createSupplier(
      {
        organization_id: auth.org.id,
        razao_social,
        nome_fantasia,
        cnpj_cpf,
        inscricao_estadual,
        codigo_interno,
        telefone,
        celular,
        email,
        site,
        contato_principal,
        observacoes,
        status: status || 'ATIVO',
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        estado,
        pais: pais || 'Brasil',
      },
      { id: auth.user.id, nome: auth.user.nome }
    );

    return NextResponse.json({
      success: true,
      supplier: newSupplier,
      ...newSupplier,
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao cadastrar fornecedor' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 400 }
    );
  }
}
