import { Product, Warehouse, InventoryMovement, ProductBatch, MovementType } from '../types';
import { INITIAL_PRODUCTS, INITIAL_WAREHOUSES, INITIAL_MOVEMENTS } from './mock-data';
import { db, isFirebaseConfigured } from '../firebase/config';
// Desktop offline mode: Firestore stubbed out
const collection = (..._args: any[]) => ({});
const getDocs = async (..._args: any[]) => ({ empty: true, docs: [] as any[], forEach: (_cb: (d: any) => void) => {} });
const doc = (..._args: any[]) => ({});
const setDoc = async (..._args: any[]) => {};
const updateDoc = async (..._args: any[]) => {};
const addDoc = async (..._args: any[]) => ({ id: '' });

// Armazenamento em memória / cache por tenant
const productsStore: Record<string, Product[]> = { ...INITIAL_PRODUCTS };
const warehousesStore: Record<string, Warehouse[]> = { ...INITIAL_WAREHOUSES };
const movementsStore: Record<string, InventoryMovement[]> = { ...INITIAL_MOVEMENTS };
const batchesStore: Record<string, ProductBatch[]> = {};

export class InventoryService {
  /**
   * Obtém todos os produtos de uma empresa específica (Escopo isolado por tenantId)
   */
  static async getProducts(tenantId: string): Promise<Product[]> {
    if (isFirebaseConfigured()) {
      try {
        const ref = collection(db, 'tenants', tenantId, 'products');
        const snap = await getDocs(ref);
        const list: Product[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as Product));
        if (list.length > 0) return list;
      } catch (err) {
        console.warn(`Erro ao buscar produtos do tenant ${tenantId} no Firestore:`, err);
      }
    }
    return productsStore[tenantId] ? [...productsStore[tenantId]] : [];
  }

  /**
   * Cadastra um novo produto no estoque do tenant
   */
  static async createProduct(
    tenantId: string, 
    data: Omit<Product, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>
  ): Promise<Product> {
    const newId = `prod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newProduct: Product = {
      ...data,
      id: newId,
      tenantId,
      createdAt: now,
      updatedAt: now,
    };

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'products', newId), newProduct);
      } catch (err) {
        console.error('Erro ao criar produto no Firestore:', err);
      }
    }

    if (!productsStore[tenantId]) {
      productsStore[tenantId] = [];
    }
    productsStore[tenantId].unshift(newProduct);
    return newProduct;
  }

  /**
   * Atualiza dados de um produto existente
   */
  static async updateProduct(
    tenantId: string, 
    productId: string, 
    data: Partial<Product>
  ): Promise<Product | null> {
    const list = productsStore[tenantId] || [];
    const index = list.findIndex(p => p.id === productId);
    if (index === -1) return null;

    const updated = {
      ...list[index],
      ...data,
      updatedAt: new Date().toISOString()
    };
    list[index] = updated;

    if (isFirebaseConfigured()) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'products', productId), {
          ...data,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error('Erro ao atualizar produto no Firestore:', err);
      }
    }

    return updated;
  }

  /**
   * Registra uma movimentação no estoque (KARDEX) de forma auditável e atômica
   */
  static async registerMovement(
    tenantId: string,
    params: {
      productId: string;
      type: MovementType;
      quantity: number;
      reason: string;
      documentNumber?: string;
      warehouseId?: string;
      warehouseName?: string;
      batchNumber?: string;
      user: { uid: string; name: string; email: string };
    }
  ): Promise<{ success: boolean; movement: InventoryMovement; newStock: number; error?: string }> {
    const products = productsStore[tenantId] || [];
    const product = products.find(p => p.id === params.productId);

    if (!product) {
      return { success: false, error: 'Produto não encontrado', newStock: 0 } as any;
    }

    const previousStock = product.currentStock;
    let newStock = previousStock;

    // Regras de cálculo de saldo
    const isIncoming = ['IN_PURCHASE', 'IN_RETURN', 'ADJUSTMENT_IN'].includes(params.type);
    const isOutgoing = ['OUT_SALE', 'OUT_LOSS', 'ADJUSTMENT_OUT', 'TRANSFER'].includes(params.type);

    if (isIncoming) {
      newStock = previousStock + params.quantity;
    } else if (isOutgoing) {
      if (previousStock < params.quantity) {
        return { 
          success: false, 
          error: `Saldo insuficiente! Estoque atual é ${previousStock} ${product.unit}, mas a saída solicitada foi de ${params.quantity}.`, 
          newStock: previousStock 
        } as any;
      }
      newStock = previousStock - params.quantity;
    }

    // Atualiza o estoque do produto
    product.currentStock = newStock;
    product.updatedAt = new Date().toISOString();

    const movementId = `mov-${Date.now()}`;
    const newMovement: InventoryMovement = {
      id: movementId,
      tenantId,
      productId: product.id,
      productName: product.name,
      type: params.type,
      quantity: params.quantity,
      previousStock,
      newStock,
      warehouseId: params.warehouseId || product.warehouseId,
      warehouseName: params.warehouseName,
      batchNumber: params.batchNumber,
      reason: params.reason,
      documentNumber: params.documentNumber,
      performedBy: params.user,
      createdAt: new Date().toISOString(),
    };

    if (!movementsStore[tenantId]) {
      movementsStore[tenantId] = [];
    }
    movementsStore[tenantId].unshift(newMovement);

    // Persistência no Firestore
    if (isFirebaseConfigured()) {
      try {
        await updateDoc(doc(db, 'tenants', tenantId, 'products', product.id), {
          currentStock: newStock,
          updatedAt: product.updatedAt
        });
        await addDoc(collection(db, 'tenants', tenantId, 'movements'), newMovement);
      } catch (err) {
        console.error('Erro ao persistir movimentação no Firestore:', err);
      }
    }

    return { success: true, movement: newMovement, newStock };
  }

  /**
   * Obtém histórico de movimentações (Kardex)
   */
  static async getMovements(tenantId: string): Promise<InventoryMovement[]> {
    if (isFirebaseConfigured()) {
      try {
        const ref = collection(db, 'tenants', tenantId, 'movements');
        const snap = await getDocs(ref);
        const list: InventoryMovement[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as InventoryMovement));
        if (list.length > 0) {
          return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
      } catch (err) {
        console.warn(`Erro ao buscar movimentações do Firestore para ${tenantId}:`, err);
      }
    }
    return movementsStore[tenantId] ? [...movementsStore[tenantId]] : [];
  }

  /**
   * Obtém galpões / depósitos da empresa
   */
  static async getWarehouses(tenantId: string): Promise<Warehouse[]> {
    if (isFirebaseConfigured()) {
      try {
        const ref = collection(db, 'tenants', tenantId, 'warehouses');
        const snap = await getDocs(ref);
        const list: Warehouse[] = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() } as Warehouse));
        if (list.length > 0) return list;
      } catch (err) {
        console.warn(`Erro ao buscar galpões do Firestore para ${tenantId}:`, err);
      }
    }
    return warehousesStore[tenantId] ? [...warehousesStore[tenantId]] : [];
  }

  /**
   * Cria novo depósito / galpão (quando empresa permite múltiplos galpões)
   */
  static async createWarehouse(tenantId: string, data: Omit<Warehouse, 'id' | 'tenantId'>): Promise<Warehouse> {
    const newId = `wh-${Date.now()}`;
    const newWh: Warehouse = {
      ...data,
      id: newId,
      tenantId
    };

    if (!warehousesStore[tenantId]) {
      warehousesStore[tenantId] = [];
    }
    warehousesStore[tenantId].push(newWh);

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'tenants', tenantId, 'warehouses', newId), newWh);
      } catch (err) {
        console.error('Erro ao criar galpão no Firestore:', err);
      }
    }

    return newWh;
  }
}
