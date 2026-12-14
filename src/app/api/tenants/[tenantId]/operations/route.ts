import { NextResponse } from 'next/server';
import { DistributorOperationsService } from '@/lib/services/distributor-operations';
import { assertTenantAccess } from '@/lib/auth/session';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    
    // Assegura dados iniciais se vazio
    DistributorOperationsService.seedInitialDataIfEmpty(organization_id);

    const suppliers = DistributorOperationsService.getSuppliers(organization_id);
    const customers = DistributorOperationsService.getCustomers(organization_id);
    const products = DistributorOperationsService.getProducts(organization_id);
    const purchases = DistributorOperationsService.getPurchases(organization_id);
    const orders = DistributorOperationsService.getOrders(organization_id);
    const movements = DistributorOperationsService.getMovements(organization_id);
    const auditLogs = DistributorOperationsService.getAuditLogs(organization_id);
    const dashboard = DistributorOperationsService.getOperationalDashboard(organization_id);

    return NextResponse.json({
      suppliers,
      customers,
      products,
      purchases,
      orders,
      movements,
      auditLogs,
      dashboard
    });
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao obter dados operacionais' }, { status });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ tenantId: string }> }
) {
  try {
    const { tenantId } = await params;
    const { org } = await assertTenantAccess(tenantId);
    const organization_id = org.id;
    const body = await req.json();
    const { action, payload } = body;

    switch (action) {
      // 1. CADASTRAR FORNECEDOR
      case 'CREATE_SUPPLIER': {
        const created = DistributorOperationsService.createSupplier(tenantId, payload);
        return NextResponse.json(created, { status: 201 });
      }

      // 2. CADASTRAR CLIENTE
      case 'CREATE_CUSTOMER': {
        const created = DistributorOperationsService.createCustomer(tenantId, payload);
        return NextResponse.json(created, { status: 201 });
      }

      // 3. CADASTRAR PRODUTO
      case 'CREATE_PRODUCT': {
        const created = DistributorOperationsService.createProduct(tenantId, payload);
        return NextResponse.json(created, { status: 201 });
      }

      // 4. CRIAR COMPRA (ORDEM DE COMPRA)
      case 'CREATE_PURCHASE': {
        const created = DistributorOperationsService.createPurchaseOrder(tenantId, payload);
        return NextResponse.json(created, { status: 201 });
      }

      // 5. RECEBER MERCADORIA DA COMPRA (ENTRADA AUTOMÁTICA EM ESTOQUE)
      case 'RECEIVE_PURCHASE': {
        const result = DistributorOperationsService.receivePurchase(tenantId, payload.purchaseId, payload.documentNumber, payload.receivedBy);
        return NextResponse.json(result);
      }

      // 6. CRIAR PEDIDO DE VENDA (RESERVA ESTOQUE SE CONFIRMADO)
      case 'CREATE_SALES_ORDER': {
        const result = DistributorOperationsService.createSalesOrder(tenantId, payload);
        if (!result.success) {
          return NextResponse.json({ error: result.error }, { status: 400 });
        }
        return NextResponse.json(result.order, { status: 201 });
      }

      // 7. SEPARAR ITEM NO PICKING
      case 'SEPARATE_ITEM': {
        const ok = DistributorOperationsService.separateItem(tenantId, payload.orderId, payload.itemId, payload.quantitySeparated);
        return NextResponse.json({ success: ok });
      }

      // 8. CONFERÊNCIA E APROVAÇÃO
      case 'APPROVE_CHECKING': {
        const ok = DistributorOperationsService.approveChecking(tenantId, payload.orderId, payload.inspectorName);
        return NextResponse.json({ success: ok });
      }

      // 9. EXPEDIÇÃO E BAIXA DEFINITIVA DE ESTOQUE
      case 'DISPATCH_ORDER': {
        const result = DistributorOperationsService.dispatchOrder(tenantId, payload.orderId, payload);
        return NextResponse.json(result);
      }

      default:
        return NextResponse.json({ error: `Ação ${action} desconhecida` }, { status: 400 });
    }
  } catch (error: any) {
    const status = error.message?.includes('Não autenticado') ? 401 : (error.message?.includes('Acesso não autorizado') ? 403 : 500);
    return NextResponse.json({ error: error.message || 'Erro ao processar operação' }, { status });
  }
}
