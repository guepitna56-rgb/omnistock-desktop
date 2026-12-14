import { Tenant, Plan, SaaSMetrics } from '../types';
import { INITIAL_TENANTS, INITIAL_PLANS } from './mock-data';
import { db, isFirebaseConfigured } from '../firebase/config';
// Desktop offline mode: Firestore stubbed out
const collection = (..._args: any[]) => ({});
const getDocs = async (..._args: any[]) => ({ empty: true, docs: [] as any[], forEach: (_cb: (d: any) => void) => {} });
const doc = (..._args: any[]) => ({});
const setDoc = async (..._args: any[]) => {};
const updateDoc = async (..._args: any[]) => {};
const deleteDoc = async (..._args: any[]) => {};
const getDoc = async (..._args: any[]) => ({ exists: () => false, id: '', data: () => ({} as any) });

// Armazenamento em memória / cache reativo quando Firebase ainda estiver em configuração
let localTenants: Tenant[] = [...INITIAL_TENANTS];
let localPlans: Plan[] = [...INITIAL_PLANS];

export class TenantService {
  /**
   * Obtém a lista de todas as contas de empresas/distribuidoras (Visão SaaS Admin)
   */
  static async getAllTenants(): Promise<Tenant[]> {
    if (isFirebaseConfigured()) {
      try {
        const querySnapshot = await getDocs(collection(db, 'tenants'));
        const tenants: Tenant[] = [];
        querySnapshot.forEach((docSnap) => {
          tenants.push({ id: docSnap.id, ...docSnap.data() } as Tenant);
        });
        if (tenants.length > 0) return tenants;
      } catch (err) {
        console.warn('Erro ao buscar tenants do Firestore, usando fallback local:', err);
      }
    }
    return [...localTenants];
  }

  /**
   * Busca uma distribuidora específica por ID
   */
  static async getTenantById(tenantId: string): Promise<Tenant | null> {
    if (isFirebaseConfigured()) {
      try {
        const docRef = doc(db, 'tenants', tenantId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return { id: docSnap.id, ...docSnap.data() } as Tenant;
        }
      } catch (err) {
        console.warn('Erro ao buscar tenant no Firestore:', err);
      }
    }
    const found = localTenants.find(t => t.id === tenantId);
    return found ? { ...found } : null;
  }

  /**
   * Cria uma nova conta de distribuidora/empresa pelo Admin do SaaS
   */
  static async createTenant(data: Omit<Tenant, 'id' | 'createdAt' | 'updatedAt'>): Promise<Tenant> {
    const newId = `tenant-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const newTenant: Tenant = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };

    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'tenants', newId), newTenant);
      } catch (err) {
        console.error('Erro ao salvar tenant no Firestore:', err);
      }
    }

    localTenants.unshift(newTenant);
    return newTenant;
  }

  /**
   * Atualiza o status de uma distribuidora (Ativar, Suspender, etc.)
   */
  static async updateTenantStatus(tenantId: string, status: Tenant['status']): Promise<void> {
    if (isFirebaseConfigured()) {
      try {
        const docRef = doc(db, 'tenants', tenantId);
        await updateDoc(docRef, { status, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Erro ao atualizar status do tenant no Firestore:', err);
      }
    }

    localTenants = localTenants.map(t => 
      t.id === tenantId ? { ...t, status, updatedAt: new Date().toISOString() } : t
    );
  }

  /**
   * Atualiza configurações e módulos de uma empresa (Ex: porte pequeno -> grande)
   */
  static async updateTenantSettings(tenantId: string, settings: Partial<Tenant['settings']>): Promise<void> {
    const existing = localTenants.find(t => t.id === tenantId);
    if (!existing) return;

    const updatedSettings = { ...existing.settings, ...settings };

    if (isFirebaseConfigured()) {
      try {
        const docRef = doc(db, 'tenants', tenantId);
        await updateDoc(docRef, { 
          settings: updatedSettings, 
          updatedAt: new Date().toISOString() 
        });
      } catch (err) {
        console.error('Erro ao atualizar settings no Firestore:', err);
      }
    }

    localTenants = localTenants.map(t => 
      t.id === tenantId ? { ...t, settings: updatedSettings, updatedAt: new Date().toISOString() } : t
    );
  }

  /**
   * Obtém métricas gerais para o Dashboard do SaaS
   */
  static async getSaaSMetrics(): Promise<SaaSMetrics> {
    const tenants = await this.getAllTenants();
    const plans = await this.getPlans();

    const active = tenants.filter(t => t.status === 'active');
    const small = tenants.filter(t => t.scale === 'small').length;
    const large = tenants.filter(t => t.scale === 'large' || t.scale === 'medium').length;

    // Calcular MRR estimado com base nos planos
    const planMap = new Map(plans.map(p => [p.id, p.priceMonthly]));
    const estimatedMRR = active.reduce((sum, t) => sum + (planMap.get(t.planId) || 0), 0);

    return {
      totalTenants: tenants.length,
      activeTenants: active.length,
      smallStockTenants: small,
      largeStockTenants: large,
      estimatedMRR,
      totalProductsAcrossAllTenants: 1250 // Estimativa agregada
    };
  }

  /**
   * Retorna os planos cadastrados na plataforma
   */
  static async getPlans(): Promise<Plan[]> {
    return [...localPlans];
  }
}
