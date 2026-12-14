/**
 * Utilitário para tratamento de unidades de medida e quantidades no estoque
 * Regra de Negócio:
 * - Unidades Discretas ('UN', 'CX', 'PCT', 'FD'): aceitam APENAS números inteiros.
 * - Unidades de Peso e Medidas ('KG', 'G', 'L', 'ML'): aceitam decimais (até 3 casas).
 */

export const DISCRETE_UNITS = ['UN', 'CX', 'PCT', 'FD'] as const;
export const MEASURE_UNITS = ['KG', 'G', 'L', 'ML'] as const;

export type DiscreteUnit = typeof DISCRETE_UNITS[number];
export type MeasureUnit = typeof MEASURE_UNITS[number];

/**
 * Retorna true se a unidade de medida for discreta (inteira)
 */
export function isDiscreteUnit(unit?: string | null): boolean {
  if (!unit) return false;
  return DISCRETE_UNITS.includes(unit.trim().toUpperCase() as any);
}

/**
 * Converte string digitada no padrão pt-BR ou internacional para número
 */
export function parseLocaleQuantity(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  
  const clean = value.toString().trim();
  if (!clean) return 0;

  // Se possui ambos ponto e vírgula:
  if (clean.includes(',') && clean.includes('.')) {
    const lastComma = clean.lastIndexOf(',');
    const lastDot = clean.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Padrão brasileiro: 1.000,50 -> 1000.50
      return parseFloat(clean.replace(/\./g, '').replace(',', '.'));
    } else {
      // Padrão americano: 1,000.50 -> 1000.50
      return parseFloat(clean.replace(/,/g, ''));
    }
  }

  // Se possui apenas vírgula: "9,001" -> 9.001
  if (clean.includes(',')) {
    const parsed = parseFloat(clean.replace(',', '.'));
    return isNaN(parsed) ? 0 : parsed;
  }

  // Se possui apenas ponto ou dígitos:
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Validação rigorosa de quantidade considerando a unidade de medida
 */
export function validateQuantityForUnit(
  value: string | number | null | undefined,
  unit?: string | null
): { valid: boolean; error?: string; quantity: number } {
  const qty = parseLocaleQuantity(value);

  if (isNaN(qty) || qty <= 0) {
    return { valid: false, error: 'A quantidade deve ser maior que zero.', quantity: 0 };
  }

  const discrete = isDiscreteUnit(unit);

  if (discrete) {
    // Para unidades discretas (UN, CX, PCT, FD): deve ser estritamente número inteiro
    if (!Number.isInteger(qty)) {
      return {
        valid: false,
        error: `Produtos com unidade "${unit?.toUpperCase() || 'UN'}" aceitam apenas números inteiros. Decimais são permitidos apenas para Peso ou Medidas (KG, G, L, ML).`,
        quantity: Math.round(qty),
      };
    }
    return { valid: true, quantity: Math.round(qty) };
  }

  // Para peso e medidas (KG, G, L, ML): arredonda para no máximo 3 casas decimais
  const rounded = Math.round(qty * 1000) / 1000;
  return { valid: true, quantity: rounded };
}

/**
 * Formata número para exibição visual pt-BR
 */
export function formatLocaleQuantity(value: number, unit?: string | null): string {
  if (isNaN(value)) return '0';
  const discrete = isDiscreteUnit(unit);
  return value.toLocaleString('pt-BR', {
    maximumFractionDigits: discrete ? 0 : 3,
    minimumFractionDigits: 0,
  });
}
