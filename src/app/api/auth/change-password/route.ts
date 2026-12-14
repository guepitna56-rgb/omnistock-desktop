import { NextResponse } from 'next/server';
import { getCurrentUserAndOrg } from '@/lib/auth/session';
import { Database } from '@/lib/db/database';
import { verifyCredential, hashCredential } from '@/lib/auth/crypto';

export async function POST(req: Request) {
  try {
    const current = await getCurrentUserAndOrg();
    if (!current) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const { currentPassword, newName, newEmail, newPassword } = await req.json();

    if (!currentPassword) {
      return NextResponse.json({ error: 'A senha atual é obrigatória para confirmar as alterações.' }, { status: 400 });
    }

    const user = Database.getUserByEmail(current.user.email);
    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }

    const isValid = verifyCredential(currentPassword, user.senha_hash || '');
    if (!isValid) {
      return NextResponse.json({ error: 'A senha atual está incorreta.' }, { status: 400 });
    }

    const updates: Record<string, any> = {};

    if (typeof newName === 'string' && newName.trim().length >= 2) {
      updates.nome = newName.trim();
    }

    let credentialsChanged = false;

    if (typeof newEmail === 'string' && newEmail.trim() && newEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      const cleanEmail = newEmail.trim().toLowerCase();
      const existing = Database.getUserByEmail(cleanEmail);
      if (existing && existing.id !== user.id) {
        return NextResponse.json({ error: 'Este e-mail já está em uso por outro usuário.' }, { status: 400 });
      }
      updates.email = cleanEmail;
      credentialsChanged = true;
    }

    if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return NextResponse.json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' }, { status: 400 });
      }
      updates.senha_hash = hashCredential(newPassword.trim());
      credentialsChanged = true;
    }

    if (credentialsChanged) {
      updates.is_default_credentials = false;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nenhuma alteração informada.' }, { status: 400 });
    }

    Database.updateUser(user.id, updates as any, { id: user.id, nome: updates.nome || user.nome });

    return NextResponse.json({
      success: true,
      message: 'Dados da conta e segurança atualizados com sucesso!',
      credentialsChanged,
    });
  } catch (err) {
    console.error('Erro ao atualizar conta e segurança:', err);
    return NextResponse.json({ error: 'Erro interno ao atualizar conta.' }, { status: 500 });
  }
}
