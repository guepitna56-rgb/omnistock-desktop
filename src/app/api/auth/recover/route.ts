import { NextResponse } from 'next/server';
import { Database } from '@/lib/db/database';
import { checkLoginRateLimit, recordFailedLogin } from '@/lib/auth/rate-limiter';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email } = body;
    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Informe o e-mail cadastrado' }, { status: 400 });
    }

    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || '127.0.0.1';
    const rateLimitKey = `recover:${clientIp}`;

    const rateStatus = checkLoginRateLimit(rateLimitKey);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        { error: 'Muitas solicitações de recuperação recentes. Aguarde alguns minutos antes de tentar novamente.' },
        { status: 429 }
      );
    }

    recordFailedLogin(rateLimitKey);

    const user = Database.getUserByEmail(email.trim());
    if (user) {
      Database.logAudit({
        organization_id: user.organization_id,
        user_id: user.id,
        user_nome: user.nome,
        acao: 'RECUPERACAO_SENHA',
        entidade: 'AUTENTICACAO',
        entidade_id: user.id,
        detalhes: `Solicitação de redefinição de acesso para ${email}`,
      });
    }

    // Por segurança e boas práticas, retorna mensagem genérica de sucesso mesmo se o email não existir
    return NextResponse.json({
      success: true,
      message: 'Se o e-mail estiver cadastrado, as instruções de recuperação serão encaminhadas para o endereço informado.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Erro ao processar solicitação' }, { status: 500 });
  }
}
