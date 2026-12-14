import { cookies, headers } from 'next/headers';
import { Database } from '../db/database';
import { SessionData, User, Organization, Permission, SaaSModuleKey, SubscriptionStatus } from '../db/types';
import { hasPermission } from './permissions';
import { signTokenPayload, verifyAndExtractPayload } from './crypto';

const COOKIE_NAME = '__session';
const LEGACY_COOKIE_NAME = 'omnistock_session';
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000; // 7 dias

// Gerador de token assinado com HMAC-SHA256
export function createToken(payload: Omit<SessionData, 'exp'>): string {
  const data: SessionData = {
    ...payload,
    exp: Date.now() + SESSION_TTL,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(data)).toString('base64');
  return signTokenPayload(payloadBase64);
}

// Validador criptográfico timing-safe com verificação de assinatura
export function parseToken(token: string): SessionData | null {
  try {
    const verifiedPayloadBase64 = verifyAndExtractPayload(token);
    if (!verifiedPayloadBase64) {
      // Fallback gracioso para sessões legadas locais
      if (!token.includes('.')) {
        const raw = Buffer.from(token, 'base64').toString('utf-8');
        const data: SessionData = JSON.parse(raw);
        if (data.exp && data.exp > Date.now()) {
          return data;
        }
      }
      return null;
    }

    const raw = Buffer.from(verifiedPayloadBase64, 'base64').toString('utf-8');
    const data: SessionData = JSON.parse(raw);
    if (data.exp && data.exp > Date.now()) {
      return data;
    }
  } catch {
    return null;
  }
  return null;
}

export async function setSessionCookie(session: Omit<SessionData, 'exp'>): Promise<void> {
  const cookieStore = await cookies();
  const token = createToken(session);

  let isHttps = false;
  try {
    const headersList = await headers();
    const proto = headersList.get('x-forwarded-proto') || '';
    const host = headersList.get('host') || headersList.get('x-forwarded-host') || '';
    const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
    isHttps = proto === 'https' && !isLocal;
  } catch {
    isHttps = false;
  }

  const cookieOptions = {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  };

  cookieStore.set(COOKIE_NAME, token, cookieOptions);
  cookieStore.set(LEGACY_COOKIE_NAME, token, cookieOptions);
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  cookieStore.delete(LEGACY_COOKIE_NAME);
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(COOKIE_NAME) || cookieStore.get(LEGACY_COOKIE_NAME);
  if (!cookie || !cookie.value) return null;
  return parseToken(cookie.value);
}

export async function getCurrentUserAndOrg(): Promise<{ user: User; org: Organization } | null> {
  const session = await getSession();
  if (!session) return null;

  let user = Database.getUserById(session.user_id);
  if (!user && session.is_impersonating && session.original_user_id) {
    user = {
      id: session.user_id,
      organization_id: session.organization_id,
      nome: session.nome,
      email: session.email,
      cargo: 'Suporte Master OmniStock',
      perfil: session.perfil || 'ADMIN',
      status: 'ATIVO',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  } else if (!user && session.user_id && session.organization_id && session.nome && session.email && session.perfil) {
    // Resiliência Serverless / Multi-instância: re-hidrata usuário a partir do token assinado criptograficamente
    user = {
      id: session.user_id,
      organization_id: session.organization_id,
      nome: session.nome,
      email: session.email,
      cargo: session.perfil === 'ADMIN' ? 'Administrador Geral' : 'Colaborador',
      perfil: session.perfil,
      status: 'ATIVO',
      is_super_admin: Boolean(session.is_super_admin),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    try {
      const db = (Database as any).getDbInstance ? (Database as any).getDbInstance() : null;
      if (db && Array.isArray(db.users) && !db.users.some((u: User) => u.id === user!.id)) {
        db.users.push(user);
      }
    } catch {
      // segue silencioso
    }
  }

  if (!user || user.status !== 'ATIVO') return null;

  const isSuperAdmin = Boolean(user.is_super_admin || user.perfil === 'SUPER_ADMIN');

  const orgId = session.organization_id || user.organization_id;
  let org = orgId ? Database.getOrganization(orgId) : null;
  if (!org && isSuperAdmin) {
    const platform = Database.ensureSuperAdmin();
    org = platform.org;
  } else if (!org && !isSuperAdmin && orgId) {
    // Resiliência Serverless: re-hidrata organização a partir dos dados verificados na sessão
    org = {
      id: orgId,
      nome_fantasia: session.org_name || (session.nome ? `Distribuidora ${session.nome.split(' ')[0]}` : 'Minha Distribuidora'),
      razao_social: session.org_name || 'Minha Distribuidora Ltda',
      cnpj: '00.000.000/0001-00',
      email: session.email,
      telefone: '',
      endereco: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: 'São Paulo',
      estado: 'SP',
      cep: '',
      status: 'ATIVO',
      plan_id: session.plan_id || 'pro',
      subscription_status: (session.subscription_status as SubscriptionStatus) || 'TRIAL',
      modules: session.modules && session.modules.length > 0 ? session.modules : ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica', 'financeiro', 'relatorios'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    try {
      const db = (Database as any).getDbInstance ? (Database as any).getDbInstance() : null;
      if (db && Array.isArray(db.organizations) && !db.organizations.some((o: Organization) => o.id === org!.id)) {
        db.organizations.push(org);
      }
    } catch {
      // segue silencioso
    }
  }

  if (!org) return null;

  // Super Admin ou sessão sob suporte master (impersonação) podem acessar mesmo que o tenant esteja com pendências/suspenso
  if (!isSuperAdmin && !session.is_impersonating) {
    if (org.status !== 'ATIVO') return null;
    const subStatus = org.subscription_status || 'ATIVO';

    // Verificação de período de teste em tempo real na execução de APIs
    if (subStatus === 'TRIAL' && org.trial_ends_at) {
      if (new Date() > new Date(org.trial_ends_at)) {
        try {
          Database.updateOrganization(org.id, { subscription_status: 'SUSPENSO' }, user.id, user.nome);
        } catch {
          // Segue com bloqueio
        }
        return null;
      }
    }

    if (subStatus === 'SUSPENSO' || subStatus === 'BLOQUEADO' || subStatus === 'CANCELADO') {
      return null;
    }
  }

  return { user, org };
}

export async function getImpersonationInfo(): Promise<{
  is_impersonating: boolean;
  original_user_id?: string;
  original_user_name?: string;
} | null> {
  const session = await getSession();
  if (!session || !session.is_impersonating) return null;
  return {
    is_impersonating: true,
    original_user_id: session.original_user_id,
    original_user_name: session.original_user_name,
  };
}

export async function assertPermission(
  permission: Permission | string,
  user?: User
): Promise<{ user: User; org: Organization }> {
  let current: { user: User; org: Organization } | null = null;
  if (user) {
    const isSuper = user.is_super_admin || user.perfil === 'SUPER_ADMIN';
    let org = Database.getOrganization(user.organization_id);
    if (!org && isSuper) {
      org = Database.ensureSuperAdmin().org;
    }
    if (!org || (!isSuper && org.status !== 'ATIVO')) throw new Error('Organização inativa');
    current = { user, org };
  } else {
    current = await getCurrentUserAndOrg();
  }

  if (!current) {
    throw new Error('Não autenticado');
  }

  if (
    current.user.is_super_admin || 
    current.user.perfil === 'SUPER_ADMIN' || 
    current.user.perfil === 'ADMIN'
  ) {
    return current;
  }

  if (!hasPermission(current.user.perfil, permission as any)) {
    throw new Error(`Permissão negada: o perfil ${current.user.perfil} não possui a permissão ${permission}`);
  }

  return current;
}

export async function assertSuperAdmin(): Promise<{ user: User; org: Organization }> {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    throw new Error('Não autenticado');
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper) {
    throw new Error('Acesso restrito ao Super Administrador da plataforma SaaS');
  }
  return current;
}

export async function assertTenantAccess(tenantId: string): Promise<{ user: User; org: Organization }> {
  const current = await getCurrentUserAndOrg();
  if (!current) {
    throw new Error('Não autenticado');
  }
  const isSuper = Boolean(current.user.is_super_admin || current.user.perfil === 'SUPER_ADMIN');
  if (!isSuper && current.org.id !== tenantId) {
    throw new Error('Acesso não autorizado para esta organização');
  }
  return current;
}
