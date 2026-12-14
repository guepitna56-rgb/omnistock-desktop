import { SalesOrder, SalesOrderItem } from './types';
import { OrderStatus } from '@/types/status';
import { db, isFirebaseConfigured } from '@/lib/firebase/config';
// Desktop offline mode: Firestore stubbed out
const collection = (..._args: any[]) => ({});
const getDocs = async (..._args: any[]) => ({ empty: true, docs: [] as any[], forEach: (_cb: (d: any) => void) => {} });
const doc = (..._args: any[]) => ({});
const setDoc = async (..._args: any[]) => {};
const updateDoc = async (..._args: any[]) => {};

// Armazenamento em memória por tenant para desenvolvimento e fallback
const ordersStore: Record<string, SalesOrder[]> = {
  'tenant-distribuidora-norte': [
    {
      id: 'ord-1842',
      organizationId: 'tenant-distribuidora-norte',
      orderNumber: 'PED-1842',
      customerId: 'cli-01',
      customerName: 'Supermercado Bom Preço',
      sellerName: 'Lucas Vendas',
      status: OrderStatus.CONFIRMED, // Pronto para separação
      subtotal: 1850.00,
      discount: 50.00,
      total: 1800.00,
      notes: 'Entregar até as 17h na doca 2',
      createdAt: '2026-03-07T08:30:00Z',
      updatedAt: '2026-03-07T08:35:00Z',
      items: [
        {
          id: 'item-1',
          orderId: 'ord-1842',
          productId: 'prod-101',
          productName: 'Óleo de Soja Refinado 900ml (Caixa c/ 20un)',
          sku: 'OLE-SOJ-CX20',
          quantityRequested: 10,
          quantitySeparated: 0,
          quantityChecked: 0,
          unitPrice: 132.00,
          discount: 0,
          totalPrice: 1320.00,
          location: 'Corredor A → Prateleira 03 → Posição 07'
        },
        {
          id: 'item-2',
          orderId: 'ord-1842',
          productId: 'prod-102',
          productName: 'Arroz Tipo 1 Branco 5kg (Fardo c/ 6un)',
          sku: 'ARR-T1-FD6',
          quantityRequested: 3,
          quantitySeparated: 0,
          quantityChecked: 0,
          unitPrice: 168.00,
          discount: 0,
          totalPrice: 504.00,
          location: 'Corredor B → Prateleira 01 → Posição 02'
        }
      ]
    },
    {
      id: 'ord-1841',
      organizationId: 'tenant-distribuidora-norte',
      orderNumber: 'PED-1841',
      customerId: 'cli-02',
      customerName: 'Mercearia Central',
      sellerName: 'Ana Vendas',
      status: OrderStatus.PICKING, // Em separação
      subtotal: 669.00,
      discount: 0,
      total: 669.00,
      notes: '',
      createdAt: '2026-03-07T08:00:00Z',
      updatedAt: '2026-03-07T09:10:00Z',
      items: [
        {
          id: 'item-3',
          orderId: 'ord-1841',
          productId: 'prod-103',
          productName: 'Leite UHT Integral 1L (Caixa c/ 12un)',
          sku: 'LEI-UHT-CX12',
          quantityRequested: 10,
          quantitySeparated: 10, // Já separado
          quantityChecked: 0,
          unitPrice: 66.90,
          discount: 0,
          totalPrice: 669.00,
          location: 'Câmara Fria A → Palete 03'
        }
      ]
    }
  ]
};

export class OrderService {
  static async getOrders(tenantId: string): Promise<SalesOrder[]> {
    if (isFirebaseConfigured()) {
      try {
        const ref = collection(db, 'tenants', tenantId, 'orders');
        const snap = await getDocs(ref);
        const list: SalesOrder[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as SalesOrder));
        if (list.length > 0) return list;
      } catch (err) {
        console.warn(`Erro ao buscar pedidos no Firestore:`, err);
      }
    }
    return ordersStore[tenantId] ? [...ordersStore[tenantId]] : [];
  }

  static async createOrder(tenantId: string, orderData: Omit<SalesOrder, 'id' | 'organizationId' | 'createdAt' | 'updatedAt'>): Promise<SalesOrder> {
    const newId = `ord-${Date.now()}`;
    const now = new Date().toISOString();

    const newOrder: SalesOrder = {
      ...orderData,
      id: newId,
      organizationId: tenantId,
      createdAt: now,
      updatedAt: now,
    };

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'orders', newId), newOrder);
      } catch (err) {
        console.error('Erro ao salvar pedido no Firestore:', err);
      }
    }

    if (!ordersStore[tenantId]) {
      ordersStore[tenantId] = [];
    }
    ordersStore[tenantId].unshift(newOrder);
    return newOrder;
  }

  static async updateOrderStatus(tenantId: string, orderId: string, newStatus: SalesOrder['status']): Promise<SalesOrder | null> {
    const list = ordersStore[tenantId] || [];
    const order = list.find(o => o.id === orderId);
    if (!order) return null;

    order.status = newStatus;
    order.updatedAt = new Date().toISOString();

    if (isFirebaseConfigured()) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'orders', orderId), {
          status: newStatus,
          updatedAt: order.updatedAt,
        });
      } catch (err) {
        console.error('Erro ao atualizar status do pedido no Firestore:', err);
      }
    }

    return order;
  }

  static async updateItemSeparated(tenantId: string, orderId: string, itemId: string, qtySeparated: number): Promise<SalesOrder | null> {
    const list = ordersStore[tenantId] || [];
    const order = list.find(o => o.id === orderId);
    if (!order) return null;

    const item = order.items.find(i => i.id === itemId);
    if (item) {
      item.quantitySeparated = qtySeparated;
      order.updatedAt = new Date().toISOString();

      // Se começou a separar, atualiza o pedido para PICKING
      if (order.status === OrderStatus.CONFIRMED && qtySeparated > 0) {
        order.status = OrderStatus.PICKING;
      }
    }

    return order;
  }
}
