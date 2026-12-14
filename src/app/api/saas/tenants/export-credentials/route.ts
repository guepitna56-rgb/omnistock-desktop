import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { getCurrentUserAndOrg } from '@/lib/auth/session';

export async function GET(req: Request) {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
    if (!isSuper) {
      return NextResponse.json(
        { error: 'Acesso restrito ao Super Administrador da plataforma SaaS' },
        { status: 403 }
      );
    }

    const credentials = Database.exportTenantCredentials();

    const url = new URL(req.url);
    const format = url.searchParams.get('format') || 'csv';

    if (format === 'json') {
      return NextResponse.json({ credentials });
    }

    // Gerar CSV com UTF-8 BOM para compatibilidade com Excel no Windows
    const headers = [
      'ID Distribuidora',
      'Razão Social',
      'Nome Fantasia',
      'CNPJ',
      'Email Empresa',
      'Telefone',
      'Plano',
      'Status Assinatura',
      'Nome Administrador',
      'Email Login Administrador',
      'Senha de Acesso / Backup',
      'Criado Em',
    ];

    const escapeCsv = (str: any) => {
      const val = str === null || str === undefined ? '' : String(str);
      if (val.includes(';') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const rows = credentials.map((c) =>
      [
        escapeCsv(c.tenant_id),
        escapeCsv(c.razao_social),
        escapeCsv(c.nome_fantasia),
        escapeCsv(c.cnpj),
        escapeCsv(c.email_empresa),
        escapeCsv(c.telefone),
        escapeCsv(c.plano),
        escapeCsv(c.status_assinatura),
        escapeCsv(c.admin_nome),
        escapeCsv(c.admin_email),
        escapeCsv(c.admin_senha),
        escapeCsv(c.criado_em),
      ].join(';')
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');

    return new Response(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="backup_credenciais_distribuidoras_${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Erro ao exportar credenciais de distribuidoras' },
      { status: 400 }
    );
  }
}
