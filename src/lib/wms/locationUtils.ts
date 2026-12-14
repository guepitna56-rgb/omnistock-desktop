import { LocationType } from '@/lib/db/types';

/**
 * Calcula um código de checagem rápido de 2 dígitos (10 a 99)
 * para o operador confirmar que está na prateleira certa.
 */
export function calculateCheckDigit(codigo: string): string {
  if (!codigo) return '10';
  let hash = 0;
  for (let i = 0; i < codigo.length; i++) {
    const charCode = codigo.charCodeAt(i);
    hash = (hash * 31 + charCode * (i + 1)) % 1000003;
  }
  const digit = (Math.abs(hash) % 89) + 10;
  return digit.toString().padStart(2, '0');
}

export interface WarehouseGenConfig {
  prefixo?: string; // Ex: 'Z1', 'G1'
  ruaTipo: 'LETRAS' | 'NUMEROS';
  ruaInicio: string; // 'A' ou '1'
  ruaFim: string; // 'D' ou '10'
  moduloInicio: number;
  moduloFim: number;
  nivelInicio: number;
  nivelFim: number;
  vaoInicio: number;
  vaoFim: number;
  autoPickingGround: boolean; // Nível 1 = chão (pega na mão); Níveis 2+ = estoque alto
}

export interface GeneratedLocationItem {
  codigo: string;
  nome: string;
  tipo: LocationType;
  descricao: string;
  rua: string;
  modulo: number;
  nivel: number;
  vao: number;
}

/**
 * Decompõe o código da prateleira (ex: 'A-03-02-01') em partes simples.
 */
export function parseLocationComponents(codigo: string): {
  rua?: string;
  modulo?: string;
  nivel?: string;
  vao?: string;
  rotuloCurto: string;
} {
  if (!codigo) return { rotuloCurto: '' };
  
  const parts = codigo.split(/[-_/.]/);
  if (parts.length >= 4) {
    const rua = parts[0];
    const modulo = parts[1];
    const nivel = parts[2];
    const vao = parts[3];
    return {
      rua: `Rua ${rua}`,
      modulo: `Estante ${modulo}`,
      nivel: `Andar ${nivel}`,
      vao: `Vão ${vao}`,
      rotuloCurto: `Rua ${rua} · Estante ${modulo} · Andar ${nivel} · Vão ${vao}`,
    };
  } else if (parts.length === 3) {
    return {
      rua: `Rua ${parts[0]}`,
      modulo: `Estante ${parts[1]}`,
      nivel: `Andar ${parts[2]}`,
      rotuloCurto: `Rua ${parts[0]} · Estante ${parts[1]} · Andar ${parts[2]}`,
    };
  }

  return { rotuloCurto: codigo };
}

/**
 * Gera a sequência de prateleiras do galpão de forma automática.
 */
export function generateWarehouseLocations(config: WarehouseGenConfig): GeneratedLocationItem[] {
  const result: GeneratedLocationItem[] = [];

  const ruas: string[] = [];
  if (config.ruaTipo === 'LETRAS') {
    const startChar = (config.ruaInicio || 'A').toUpperCase().charCodeAt(0);
    const endChar = (config.ruaFim || 'A').toUpperCase().charCodeAt(0);
    const min = Math.min(startChar, endChar);
    const max = Math.max(startChar, endChar);
    for (let c = min; c <= max; c++) {
      ruas.push(String.fromCharCode(c));
    }
  } else {
    const start = Math.max(1, parseInt(config.ruaInicio || '1', 10));
    const end = Math.max(start, parseInt(config.ruaFim || '1', 10));
    for (let i = start; i <= end; i++) {
      ruas.push(i.toString().padStart(2, '0'));
    }
  }

  const modStart = Math.max(1, config.moduloInicio);
  const modEnd = Math.max(modStart, config.moduloFim);

  const nivStart = Math.max(1, config.nivelInicio);
  const nivEnd = Math.max(nivStart, config.nivelFim);

  const vaoStart = Math.max(1, config.vaoInicio);
  const vaoEnd = Math.max(vaoStart, config.vaoFim);

  const prefixoPart = config.prefixo?.trim() ? `${config.prefixo.trim().toUpperCase()}-` : '';

  for (const rua of ruas) {
    for (let m = modStart; m <= modEnd; m++) {
      const modStr = m.toString().padStart(2, '0');
      for (let n = nivStart; n <= nivEnd; n++) {
        const nivStr = n.toString().padStart(2, '0');
        for (let v = vaoStart; v <= vaoEnd; v++) {
          const vaoStr = v.toString().padStart(2, '0');

          const codigo = `${prefixoPart}${rua}-${modStr}-${nivStr}-${vaoStr}`;
          const isGroundPicking = config.autoPickingGround && n === 1;
          const tipo: LocationType = isGroundPicking ? 'separacao' : 'armazenagem';

          const nome = isGroundPicking
            ? `Fácil Acesso: Rua ${rua}, Estante ${m}, Andar ${n}`
            : `Estoque Alto: Rua ${rua}, Estante ${m}, Andar ${n}`;

          const descricao = isGroundPicking
            ? `Prateleira baixa no chão (Vão ${v}). O operador pega direto na mão sem escada.`
            : `Prateleira alta de reserva (Andar ${n}, Vão ${v}). Requer escada ou empilhadeira.`;

          result.push({
            codigo,
            nome,
            tipo,
            descricao,
            rua,
            modulo: m,
            nivel: n,
            vao: v,
          });
        }
      }
    }
  }

  return result;
}
