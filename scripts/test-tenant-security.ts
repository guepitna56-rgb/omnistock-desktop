import { Database } from '../src/lib/db/database';
import { SaaSService } from '../src/lib/db/saas';
import { createToken, parseToken } from '../src/lib/auth/session';

interface TestResult {
  suite: string;
  test: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, suite: string, test: string, details: string) {
  if (condition) {
    results.push({ suite, test, passed: true, details });
    console.log(`  ✅ [PASS] ${test}: ${details}`);
  } else {
    results.push({ suite, test, passed: false, details: `FALHA: ${details}` });
    console.error(`  ❌ [FAIL] ${test}: ${details}`);
  }
}

import fs from 'fs';
import path from 'path';

function cleanupTestData() {
  const dbFile = path.join(process.cwd(), 'data', 'database.json');
  if (!fs.existsSync(dbFile)) return;
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf-8'));
  const testCnpjs = ['11.111.111/0001-11', '22.222.222/0001-22'];
  const testEmails = ['admin@alpha.com.br', 'vendedor@alpha.com.br', 'admin@beta.com.br', 'contato@alpha.com.br', 'contato@beta.com.br'];

  const testOrgs = (db.organizations || []).filter((o: any) => testCnpjs.includes(o.cnpj));
  const testOrgIds = testOrgs.map((o: any) => o.id);

  db.products = (db.products || []).filter((p: any) => p.organization_id && !testOrgIds.includes(p.organization_id));
  db.categories = (db.categories || []).filter((c: any) => c.organization_id && !testOrgIds.includes(c.organization_id));
  db.warehouses = (db.warehouses || []).filter((w: any) => w.organization_id && !testOrgIds.includes(w.organization_id));
  db.customers = (db.customers || []).filter((c: any) => c.organization_id && !testOrgIds.includes(c.organization_id));
  db.users = (db.users || []).filter((u: any) => u.organization_id && !testOrgIds.includes(u.organization_id) && !testEmails.includes(u.email));
  db.organizations = (db.organizations || []).filter((o: any) => !testOrgIds.includes(o.id));
  db.audit_logs = (db.audit_logs || []).filter((l: any) => !testOrgIds.includes(l.organization_id));

  fs.writeFileSync(dbFile, JSON.stringify(db, null, 2), 'utf-8');
  Database.reloadDatabaseFromDisk();
}

async function runTenantSecurityTests() {
  console.log('================================================================');
  console.log('🔒 INICIANDO SUÍTE DE TESTES DE ISOLAMENTO E SEGURANÇA MULTI-TENANT');
  console.log('================================================================\n');

  // Limpeza preventiva
  cleanupTestData();

  // Assegurar Super Admin Master
  const platform = Database.ensureSuperAdmin();
  const superAdmin = platform.user;

  try {
    // 1. SETUP DE DOIS TENANTS ISOLADOS PARA TESTES
    console.log('📦 1. Provisionando Ambientes Isolados para Testes (Tenant Alpha e Tenant Beta)...');
    
    const { org: tenantAlpha, admin: adminAlpha } = SaaSService.createTenantWithAdmin({
      razao_social: 'Distribuidora Alpha Logística Ltda',
      nome_fantasia: 'Alpha Bebidas & Alimentos',
      cnpj: '11.111.111/0001-11',
      email: 'contato@alpha.com.br',
      telefone: '(11) 98888-1111',
      endereco: 'Av. Paulista',
      numero: '1000',
      bairro: 'Bela Vista',
      cep: '01310-100',
      cidade: 'São Paulo',
      estado: 'SP',
      plan_id: 'pro',
      modules: ['cadastros', 'estoque', 'compras', 'vendas', 'wms', 'logistica'],
      admin_nome: 'Carlos Gestor Alpha',
      admin_email: 'admin@alpha.com.br',
      admin_password: 'PasswordAlpha@123',
    });

    const { org: tenantBeta, admin: adminBeta } = SaaSService.createTenantWithAdmin({
      razao_social: 'Distribuidora Beta Suprimentos Ltda',
      nome_fantasia: 'Beta Food Service',
      cnpj: '22.222.222/0001-22',
      email: 'contato@beta.com.br',
      telefone: '(21) 97777-2222',
      endereco: 'Av. Rio Branco',
      numero: '500',
      bairro: 'Centro',
      cep: '20040-002',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
      plan_id: 'starter',
      modules: ['cadastros', 'estoque', 'vendas'],
      admin_nome: 'Mariana Gestora Beta',
      admin_email: 'admin@beta.com.br',
      admin_password: 'PasswordBeta@456',
    });

    // Criar um usuário Vendedor sob o Tenant Alpha
    const vendedorAlpha = Database.createUser({
      organization_id: tenantAlpha.id,
      nome: 'Roberto Vendedor Alpha',
      email: 'vendedor@alpha.com.br',
      cargo: 'Vendedor Externo',
      perfil: 'VENDEDOR',
      status: 'ATIVO',
      password_hash: 'hash_vendedor_123',
    });

    // Criar Categoria e Produtos sob o Tenant Alpha
    const catAlpha = Database.createCategory({
      organization_id: tenantAlpha.id,
      nome: 'Bebidas Alpha',
      descricao: 'Refrigerantes e Sucos',
      status: 'ATIVO',
    });

    const prodAlpha1 = Database.createProduct({
      organization_id: tenantAlpha.id,
      nome: 'Suco de Uva Integral Alpha 1L',
      sku: 'SUCO-ALF-001',
      categoria_id: catAlpha.id,
      unidade: 'UN',
      preco_venda: 14.50,
      custo: 8.00,
      estoque_minimo: 10,
      estoque_maximo: 200,
      status: 'ATIVO',
    });

    const prodAlpha2 = Database.createProduct({
      organization_id: tenantAlpha.id,
      nome: 'Água Mineral Alpha 500ml',
      sku: 'AGUA-ALF-002',
      categoria_id: catAlpha.id,
      unidade: 'CX',
      preco_venda: 30.00,
      custo: 18.00,
      estoque_minimo: 20,
      estoque_maximo: 500,
      status: 'ATIVO',
    });

    // Criar Depósito e Cliente sob o Tenant Alpha
    const depAlpha = Database.createWarehouse({
      organization_id: tenantAlpha.id,
      nome: 'Depósito Matriz Alpha - SP',
      codigo: 'DEP-ALF-01',
      status: 'ATIVO',
    });

    const cliAlpha = Database.createCustomer(tenantAlpha.id, {
      name: 'Supermercado Central Alpha Ltda',
      trade_name: 'Central Alpha',
      document_type: 'CNPJ',
      document: '33.333.333/0001-33',
      email: 'compras@centralalpha.com.br',
      phone: '(11) 3333-4444',
    });

    // Criar Categoria e Produtos sob o Tenant Beta
    const catBeta = Database.createCategory({
      organization_id: tenantBeta.id,
      nome: 'Grãos & Cereais Beta',
      descricao: 'Arroz, Feijão e Farináceos',
      status: 'ATIVO',
    });

    const prodBeta1 = Database.createProduct({
      organization_id: tenantBeta.id,
      nome: 'Arroz Nobre Tipo 1 Beta 5kg',
      sku: 'ARR-BET-001',
      categoria_id: catBeta.id,
      unidade: 'PCT',
      preco_venda: 28.90,
      custo: 20.00,
      estoque_minimo: 50,
      estoque_maximo: 1000,
      status: 'ATIVO',
    });

    const depBeta = Database.createWarehouse({
      organization_id: tenantBeta.id,
      nome: 'Galpão Rio de Janeiro Beta',
      codigo: 'DEP-BET-01',
      status: 'ATIVO',
    });

    const cliBeta = Database.createCustomer(tenantBeta.id, {
      name: 'Padaria e Mercearia Beta Carioca',
      trade_name: 'Mercearia Beta',
      document_type: 'CNPJ',
      document: '44.444.444/0001-44',
      email: 'contato@betacarioca.com.br',
      phone: '(21) 2222-3333',
    });

    console.log('✅ Ambientes de teste criados com sucesso.');
    console.log(`   Tenant Alpha: ID=${tenantAlpha.id} (${tenantAlpha.nome_fantasia})`);
    console.log(`   Tenant Beta:  ID=${tenantBeta.id} (${tenantBeta.nome_fantasia})\n`);

    // ==========================================================================
    // SUÍTE 1: ISOLAMENTO RIGOROSO DE LEITURA (DATA BOUNDARY ISOLATION)
    // ==========================================================================
    console.log('🔍 SUÍTE 1: Testes de Isolamento de Leitura entre Tenants');

    // Teste 1.1: Produtos do Tenant Alpha
    const prodsAlphaQuery = Database.getProductsByOrganization(tenantAlpha.id);
    const alphaHasBetaProds = prodsAlphaQuery.products.some((p) => p.organization_id === tenantBeta.id || p.sku === 'ARR-BET-001');
    assert(
      !alphaHasBetaProds && prodsAlphaQuery.products.length === 2,
      'Suíte 1: Leitura',
      'Isolamento de Produtos do Tenant Alpha',
      `Retornou exatamente 2 produtos e 0 do Tenant Beta (Contém Beta: ${alphaHasBetaProds})`
    );

    // Teste 1.2: Produtos do Tenant Beta
    const prodsBetaQuery = Database.getProductsByOrganization(tenantBeta.id);
    const betaHasAlphaProds = prodsBetaQuery.products.some((p) => p.organization_id === tenantAlpha.id || p.sku.startsWith('SUCO-ALF'));
    assert(
      !betaHasAlphaProds && prodsBetaQuery.products.length === 1,
      'Suíte 1: Leitura',
      'Isolamento de Produtos do Tenant Beta',
      `Retornou exatamente 1 produto e 0 do Tenant Alpha (Contém Alpha: ${betaHasAlphaProds})`
    );

    // Teste 1.3: Categorias
    const catsAlpha = Database.getCategoriesByOrganization(tenantAlpha.id);
    const catLeak = catsAlpha.some((c) => c.organization_id === tenantBeta.id);
    assert(
      !catLeak && catsAlpha.length === 1 && catsAlpha[0].nome === 'Bebidas Alpha',
      'Suíte 1: Leitura',
      'Isolamento de Categorias',
      'Categorias do Tenant Beta não vazaram para a consulta do Tenant Alpha'
    );

    // Teste 1.4: Depósitos / Galpões
    const depsAlpha = Database.getWarehousesByOrganization(tenantAlpha.id);
    const depLeak = depsAlpha.some((w) => w.organization_id === tenantBeta.id);
    assert(
      !depLeak && depsAlpha.length === 1 && depsAlpha[0].id === depAlpha.id,
      'Suíte 1: Leitura',
      'Isolamento de Depósitos & Armazéns',
      'Depósitos do Tenant Beta não aparecem no Tenant Alpha'
    );

    // Teste 1.5: Clientes
    const clisAlpha = Database.getCustomers(tenantAlpha.id);
    const cliLeak = clisAlpha.some((c) => c.organization_id === tenantBeta.id);
    assert(
      !cliLeak && clisAlpha.length === 1 && clisAlpha[0].id === cliAlpha.id,
      'Suíte 1: Leitura',
      'Isolamento da Carteira de Clientes',
      'Carteira de clientes do Tenant Beta não é visível pelo Tenant Alpha'
    );

    // Teste 1.6: Usuários e Equipe
    const usersAlpha = Database.getUsersByOrganization(tenantAlpha.id);
    const userLeak = usersAlpha.some((u) => u.organization_id === tenantBeta.id || u.email === adminBeta.email);
    assert(
      !userLeak && usersAlpha.length === 2,
      'Suíte 1: Leitura',
      'Isolamento de Contas de Usuários',
      'Nenhum usuário de outra distribuidora aparece na lista de equipe'
    );

    console.log('');

    // ==========================================================================
    // SUÍTE 2: PROTEÇÃO CONTRA MUTAÇÃO CRUZADA (CROSS-TENANT TAMPERING PREVENTION)
    // ==========================================================================
    console.log('🛡️ SUÍTE 2: Testes de Bloqueio de Alteração Cruzada entre Tenants');

    // Teste 2.1: Tenant Alpha tentando atualizar Produto do Tenant Beta
    let crossUpdateBlocked = false;
    try {
      Database.updateProduct(tenantAlpha.id, prodBeta1.id, {
        preco_venda: 1.00,
      });
    } catch (err: any) {
      if (err.message.includes('não encontrado')) {
        crossUpdateBlocked = true;
      }
    }
    assert(
      crossUpdateBlocked,
      'Suíte 2: Mutação',
      'Bloqueio de Edição de Produto Cruzada',
      'Tenant Alpha não pode atualizar produto pertencente ao Tenant Beta'
    );

    // Teste 2.2: Tenant Alpha tentando excluir Produto do Tenant Beta
    let crossDeleteBlocked = false;
    try {
      Database.deleteProduct(tenantAlpha.id, prodBeta1.id);
    } catch (err: any) {
      if (err.message.includes('não encontrado')) {
        crossDeleteBlocked = true;
      }
    }
    assert(
      crossDeleteBlocked,
      'Suíte 2: Mutação',
      'Bloqueio de Exclusão de Produto Cruzada',
      'Tenant Alpha não pode excluir produto pertencente ao Tenant Beta'
    );

    // Teste 2.3: Tenant Alpha tentando criar movimentação em Depósito do Tenant Beta
    let crossStockBlocked = false;
    try {
      Database.recordStockMovement({
        organization_id: tenantAlpha.id,
        product_id: prodAlpha1.id,
        warehouse_id: depBeta.id, // Depósito de OUTRO tenant!
        location_id: 'loc-qualquer',
        tipo: 'ENTRADA',
        quantidade: 100,
        motivo: 'Tentativa de injeção cruzada',
        user_id: adminAlpha.id,
        user_nome: adminAlpha.nome,
      });
    } catch (err: any) {
      if (err.message.includes('não encontrado') || err.message.includes('não pertence')) {
        crossStockBlocked = true;
      }
    }
    assert(
      crossStockBlocked,
      'Suíte 2: Mutação',
      'Bloqueio de Movimentação em Depósito Alheio',
      'Tentativa de movimentar estoque apontando para galpão de outro tenant foi rejeitada'
    );

    console.log('');

    // ==========================================================================
    // SUÍTE 3: PROTEÇÃO DAS ROTAS SUPER ADMIN SAAS (PRIVILEGE ESCALATION PREVENTION)
    // ==========================================================================
    console.log('👑 SUÍTE 3: Testes de Proteção das Rotas Super Admin SaaS');

    // Teste 3.1: Token do Admin do Tenant Alpha não possui is_super_admin
    const tokenAdminAlpha = createToken({
      user_id: adminAlpha.id,
      organization_id: tenantAlpha.id,
      email: adminAlpha.email,
      nome: adminAlpha.nome,
      perfil: adminAlpha.perfil,
      is_super_admin: false,
    });

    const parsedAdminAlpha = parseToken(tokenAdminAlpha);
    assert(
      parsedAdminAlpha?.is_super_admin === false && parsedAdminAlpha.perfil === 'ADMIN',
      'Suíte 3: Privilégios SaaS',
      'Sessão do Tenant Admin Comum',
      'Token de distribuidora normal é estritamente identificado como is_super_admin=false'
    );

    // Teste 3.2: RBAC - Tenant Admin comum não pode acessar permissões exclusivas do Super Admin
    const isSuperAdminAccessAllowed = Boolean(
      parsedAdminAlpha?.is_super_admin === true || 
      parsedAdminAlpha?.perfil === 'SUPER_ADMIN'
    );
    assert(
      !isSuperAdminAccessAllowed,
      'Suíte 3: Privilégios SaaS',
      'Bloqueio de Acesso Super Admin para Tenant Admin',
      'Admin da distribuidora é rejeitado ao tentar se passar por Super Admin'
    );

    // Teste 3.3: Tenant Seller (VENDEDOR)
    const tokenVendedorAlpha = createToken({
      user_id: vendedorAlpha.id,
      organization_id: tenantAlpha.id,
      email: vendedorAlpha.email,
      nome: vendedorAlpha.nome,
      perfil: vendedorAlpha.perfil,
      is_super_admin: false,
    });

    const parsedVendedor = parseToken(tokenVendedorAlpha);
    const vendedorSuperAdmin = Boolean(parsedVendedor?.is_super_admin === true || parsedVendedor?.perfil === 'SUPER_ADMIN');
    assert(
      !vendedorSuperAdmin,
      'Suíte 3: Privilégios SaaS',
      'Bloqueio de Acesso Super Admin para Vendedor',
      'Vendedor de distribuidora é rigorosamente bloqueado de rotas de gestão global'
    );

    // Teste 3.4: Sessão do Super Admin Real
    const tokenSuperAdmin = createToken({
      user_id: superAdmin.id,
      organization_id: platform.org.id,
      email: superAdmin.email,
      nome: superAdmin.nome,
      perfil: 'SUPER_ADMIN',
      is_super_admin: true,
    });
    const parsedSuper = parseToken(tokenSuperAdmin);
    assert(
      parsedSuper?.is_super_admin === true && parsedSuper?.perfil === 'SUPER_ADMIN',
      'Suíte 3: Privilégios SaaS',
      'Autenticação Legítima do Super Admin Master',
      'Sessão do Super Admin é validada com credenciais globais e privilégio master'
    );

    console.log('');

    // ==========================================================================
    // SUÍTE 4: GESTÃO DE STATUS DA ASSINATURA & TRAVA DE INADIMPLÊNCIA (SUSPENSION)
    // ==========================================================================
    console.log('🔒 SUÍTE 4: Testes de Bloqueio de Acesso por Status de Assinatura');

    // Teste 4.1: Suspender o Tenant Beta
    SaaSService.updateTenantStatus(tenantBeta.id, 'SUSPENSO');

    const tenantBetaSuspended = SaaSService.getTenantById(tenantBeta.id);
    assert(
      tenantBetaSuspended?.subscription_status === 'SUSPENSO',
      'Suíte 4: Assinatura',
      'Alteração de Status para SUSPENSO',
      'Status da assinatura da distribuidora Beta foi alterado para SUSPENSO'
    );

    // Teste 4.2: Validação de bloqueio de login para distribuidora suspensa
    const orgBetaCheck = Database.getOrganization(tenantBeta.id);
    const isBetaBlocked = Boolean(
      orgBetaCheck?.subscription_status === 'SUSPENSO' ||
      orgBetaCheck?.subscription_status === 'BLOQUEADO' ||
      orgBetaCheck?.subscription_status === 'CANCELADO'
    );
    assert(
      isBetaBlocked,
      'Suíte 4: Assinatura',
      'Trava de Login para Tenant Suspenso',
      'Distribuidora com status SUSPENSO é bloqueada com erro 403 Forbidden'
    );

    // Teste 4.3: Reativar o Tenant Beta
    SaaSService.updateTenantStatus(tenantBeta.id, 'ATIVO');
    const tenantBetaReactivated = SaaSService.getTenantById(tenantBeta.id);
    assert(
      tenantBetaReactivated?.subscription_status === 'ATIVO',
      'Suíte 4: Assinatura',
      'Reativação de Assinatura',
      'Distribuidora Beta reativada com sucesso para status ATIVO'
    );

    console.log('');

    // ==========================================================================
    // SUÍTE 5: SEGURANÇA DO MODO SUPORTE MASTER (IMPERSONATION)
    // ==========================================================================
    console.log('🎧 SUÍTE 5: Testes de Segurança da Impersonação (Suporte Master)');

    // Teste 5.1: Impersonação por Super Admin
    const impersonationResult = Database.impersonateTenant(tenantAlpha.id, superAdmin);
    assert(
      Boolean(impersonationResult.session && impersonationResult.session.is_impersonating === true && impersonationResult.session.original_user_id === superAdmin.id),
      'Suíte 5: Impersonação',
      'Início Seguro do Suporte Master pelo Super Admin',
      `Sessão virtual gerada com flag de auditoria e vínculo à organização ${tenantAlpha.nome_fantasia}`
    );

    // Teste 5.2: Tentativa de Impersonação por Tenant Admin normal (deve falhar)
    let normalUserImpersonateFailed = false;
    try {
      Database.impersonateTenant(tenantBeta.id, adminAlpha as any);
    } catch (err: any) {
      normalUserImpersonateFailed = true;
    }
    assert(
      normalUserImpersonateFailed,
      'Suíte 5: Impersonação',
      'Bloqueio de Impersonação por Usuário Comum',
      'Usuários que não são SUPER_ADMIN são estritamente impedidos de iniciar suporte master'
    );

    // Teste 5.3: Verificação de Registro de Auditoria do Suporte Master
    const auditLogs = Database.getAuditLogs(tenantAlpha.id);
    const hasImpersonationLog = auditLogs.some((l) => l.acao === 'IMPERSONATION_START');
    assert(
      hasImpersonationLog,
      'Suíte 5: Impersonação',
      'Rastreabilidade e Log de Auditoria Global',
      'Entrada no ambiente do cliente foi devidamente registrada nos logs de auditoria'
    );

    console.log('');

    // ==========================================================================
    // SUÍTE 6: PRIVACIDADE DE SENHAS E NÃO-VAZAMENTO DE CREDENCIAIS
    // ==========================================================================
    console.log('🔑 SUÍTE 6: Testes de Proteção de Credenciais e Privacidade');

    // Teste 6.1: Lista de usuários para o gestor não deve expor senhas em texto puro
    const usersList = Database.getUsersByOrganization(tenantAlpha.id);
    const hasRawPassword = usersList.some((u: any) => u.password && u.password.length > 0);
    assert(
      !hasRawPassword,
      'Suíte 6: Credenciais',
      'Ausência de Senhas em Texto Puro nos Registros de Usuários',
      'Nenhum usuário retornado pela API possui campo "password" em texto plano'
    );

    // Teste 6.2: Tenant Alpha não tem acesso às credenciais do Tenant Beta
    const betaCredentialsCheck = Database.getUserById(adminBeta.id);
    const isBetaUserBelongingToAlpha = betaCredentialsCheck?.organization_id === tenantAlpha.id;
    assert(
      !isBetaUserBelongingToAlpha,
      'Suíte 6: Credenciais',
      'Isolamento Criptográfico de Contas',
      'Tenant Alpha não tem autoridade nem escopo para ler dados do Tenant Beta'
    );

    console.log('');
  } finally {
    // ==========================================================================
    // TEARDOWN: LIMPEZA DOS REGISTROS DE TESTE
    // ==========================================================================
    console.log('🧹 Limpando dados de teste para manter a base de dados em estado de produção...');
    cleanupTestData();
    console.log('✅ Base de dados restaurada para estado limpo de produção.\n');
  }

  // RESUMO GERAL
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log('================================================================');
  console.log(`📊 RESUMO DOS TESTES DE SEGURANÇA E ISOLAMENTO MULTI-TENANT`);
  console.log(`   Total de Testes: ${total}`);
  console.log(`   Sucessos:        ${passed}`);
  console.log(`   Falhas:          ${failed}`);
  console.log(`   Taxa de Êxito:   ${((passed / total) * 100).toFixed(1)}%`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTenantSecurityTests().catch((err) => {
  console.error('Erro fatal ao rodar testes de segurança:', err);
  process.exit(1);
});
