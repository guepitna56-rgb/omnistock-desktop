import { DatabaseSchema, Product } from './types';

export interface EANValidationResult {
  valid: boolean;
  type?: 'EAN-13' | 'EAN-8' | 'UPC-A' | 'DUN-14' | 'CUSTOM';
  calculatedCheckDigit?: number;
  providedCheckDigit?: number;
  reason?: string;
}

export interface DuplicateCheckResult {
  hasExactDuplicate: boolean;
  exactMatchField?: 'SKU' | 'BARCODE' | 'NAME';
  exactMatchProduct?: { id: string; nome: string; sku: string; codigo_barras?: string };
  hasSimilarProduct: boolean;
  similarProducts: Array<{
    id: string;
    nome: string;
    sku: string;
    similarity: number; // 0 a 100%
  }>;
}

export interface SKUFormatResult {
  original: string;
  sanitized: string;
  isValid: boolean;
  suggestions?: string[];
}

export class ProductSanitizationService {
  private static getDb(): DatabaseSchema {
    const { Database } = require('./database');
    return Database.getDbInstance ? Database.getDbInstance() : Database.reloadDatabaseFromDisk();
  }

  // ==========================================================================
  // 1. VALIDAÇÃO DE CÓDIGO DE BARRAS (EAN-13, EAN-8, UPC-A, DUN-14)
  // ==========================================================================
  static validateBarcode(barcode: string): EANValidationResult {
    if (!barcode || !barcode.trim()) {
      return { valid: true, type: 'CUSTOM' };
    }

    const clean = barcode.trim().replace(/\D/g, '');

    // Se tiver letras ou for código interno customizado alfanumérico
    if (clean.length !== barcode.trim().length) {
      return {
        valid: true,
        type: 'CUSTOM',
        reason: 'Código alfanumérico interno customizado (não GTIN/EAN padrão)',
      };
    }

    if (![8, 12, 13, 14].includes(clean.length)) {
      return {
        valid: false,
        reason: `Comprimento inválido para código GTIN/EAN (${clean.length} dígitos). Esperado 8, 12, 13 ou 14 dígitos.`,
      };
    }

    // Cálculo do dígito verificador padrão GS1 / Módulo 10
    const digits = clean.split('').map(Number);
    const checkDigit = digits[digits.length - 1];
    const payload = digits.slice(0, digits.length - 1);

    let sum = 0;
    // Percorre da direita para a esquerda alternando pesos 3 e 1
    let weight = 3;
    for (let i = payload.length - 1; i >= 0; i--) {
      sum += payload[i] * weight;
      weight = weight === 3 ? 1 : 3;
    }

    const calculatedCheck = (10 - (sum % 10)) % 10;
    const isValid = calculatedCheck === checkDigit;

    let type: EANValidationResult['type'] = 'EAN-13';
    if (clean.length === 8) type = 'EAN-8';
    else if (clean.length === 12) type = 'UPC-A';
    else if (clean.length === 14) type = 'DUN-14';

    return {
      valid: isValid,
      type,
      calculatedCheckDigit: calculatedCheck,
      providedCheckDigit: checkDigit,
      reason: isValid
        ? undefined
        : `Dígito verificador inválido. O dígito final fornecido foi ${checkDigit}, mas pela fórmula GS1 deveria ser ${calculatedCheck}.`,
    };
  }

  // ==========================================================================
  // 2. SANITIZAÇÃO E NORMALIZAÇÃO DE SKU
  // ==========================================================================
  static sanitizeSKU(sku: string): SKUFormatResult {
    const raw = (sku || '').trim();
    // Normaliza: remove acentos, espaços viram hífens, maiúsculas, remove caracteres especiais exceto hífens e underscores
    const normalized = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\s+/g, '-')
      .replace(/[^A-Z0-9\-_]/g, '')
      .replace(/-+/g, '-');

    const isValid = normalized.length >= 2 && normalized.length <= 40;

    return {
      original: raw,
      sanitized: normalized,
      isValid,
      suggestions: normalized !== raw ? [normalized] : undefined,
    };
  }

  // ==========================================================================
  // 3. DETECÇÃO DE DUPLICIDADE E PRODUTOS SIMILARES
  // ==========================================================================
  static checkDuplicity(
    orgId: string,
    params: {
      nome: string;
      sku: string;
      codigo_barras?: string;
      excludeId?: string;
    }
  ): DuplicateCheckResult {
    const db = this.getDb();
    const products = (db.products || []).filter(
      (p) => p.organization_id === orgId && (!params.excludeId || p.id !== params.excludeId)
    );

    const normSku = (params.sku || '').trim().toUpperCase();
    const normBarcode = (params.codigo_barras || '').trim();
    const cleanInputName = this.normalizeString(params.nome || '');

    let exactMatchField: DuplicateCheckResult['exactMatchField'];
    let exactMatchProduct: DuplicateCheckResult['exactMatchProduct'];

    for (const p of products) {
      // 1. SKU idêntico
      if (normSku && p.sku.toUpperCase() === normSku) {
        exactMatchField = 'SKU';
        exactMatchProduct = { id: p.id, nome: p.nome, sku: p.sku, codigo_barras: p.codigo_barras };
        break;
      }

      // 2. Código de barras idêntico
      if (normBarcode && p.codigo_barras && p.codigo_barras.trim() === normBarcode) {
        exactMatchField = 'BARCODE';
        exactMatchProduct = { id: p.id, nome: p.nome, sku: p.sku, codigo_barras: p.codigo_barras };
        break;
      }

      // 3. Nome exatamente igual normalizado
      if (cleanInputName && this.normalizeString(p.nome) === cleanInputName) {
        exactMatchField = 'NAME';
        exactMatchProduct = { id: p.id, nome: p.nome, sku: p.sku, codigo_barras: p.codigo_barras };
        break;
      }
    }

    // 4. Detecção de produtos similares (ex: "Coca Cola 2L" vs "Coca-Cola 2L")
    const similarProducts: DuplicateCheckResult['similarProducts'] = [];

    if (!exactMatchField && cleanInputName.length >= 3) {
      for (const p of products) {
        const pClean = this.normalizeString(p.nome);
        const similarity = this.calculateSimilarity(cleanInputName, pClean);

        if (similarity >= 0.72) {
          similarProducts.push({
            id: p.id,
            nome: p.nome,
            sku: p.sku,
            similarity: Math.round(similarity * 100),
          });
        }
      }

      similarProducts.sort((a, b) => b.similarity - a.similarity);
    }

    return {
      hasExactDuplicate: !!exactMatchField,
      exactMatchField,
      exactMatchProduct,
      hasSimilarProduct: similarProducts.length > 0,
      similarProducts: similarProducts.slice(0, 3),
    };
  }

  // ==========================================================================
  // 4. HELPERS DE COMPARAÇÃO DE STRINGS (Jaccard + Levenshtein)
  // ==========================================================================
  private static normalizeString(str: string): string {
    return str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private static calculateSimilarity(s1: string, s2: string): number {
    if (s1 === s2) return 1.0;
    if (!s1 || !s2) return 0;

    // Tokens / Palavras (Jaccard)
    const tokens1 = new Set(s1.split(' ').filter(Boolean));
    const tokens2 = new Set(s2.split(' ').filter(Boolean));

    let intersection = 0;
    for (const t of tokens1) {
      if (tokens2.has(t)) intersection++;
    }

    const union = new Set([...tokens1, ...tokens2]).size;
    const jaccard = union === 0 ? 0 : intersection / union;

    // Se as palavras forem muito similares (ex: Coca Cola 2L vs Coca-Cola 2L)
    if (jaccard >= 0.6) return jaccard;

    // Levenshtein simplificado para termos curtos
    const distance = this.levenshteinDistance(s1, s2);
    const maxLen = Math.max(s1.length, s2.length);
    const levSim = maxLen === 0 ? 1 : 1 - distance / maxLen;

    return Math.max(jaccard, levSim);
  }

  private static levenshteinDistance(a: string, b: string): number {
    const matrix: number[][] = [];
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }
}
