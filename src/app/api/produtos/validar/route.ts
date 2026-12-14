import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserAndOrg, assertPermission } from '@/lib/auth/session';
import { ProductSanitizationService } from '@/lib/db/product-sanitization';

export async function POST(req: NextRequest) {
  try {
    const auth = await getCurrentUserAndOrg();
    if (!auth) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    assertPermission('PRODUCTS_VIEW', auth.user);

    const body = await req.json();
    const { nome, sku, codigo_barras, exclude_id } = body;

    // 1. Validação de código de barras
    const barcodeValidation = codigo_barras
      ? ProductSanitizationService.validateBarcode(codigo_barras)
      : { valid: true, type: 'CUSTOM' };

    // 2. Sanitização e validação de SKU
    const skuValidation = sku
      ? ProductSanitizationService.sanitizeSKU(sku)
      : { original: '', sanitized: '', isValid: false };

    // 3. Verificação de duplicidade e produtos similares
    const duplicityCheck = ProductSanitizationService.checkDuplicity(auth.org.id, {
      nome: nome || '',
      sku: sku || '',
      codigo_barras: codigo_barras || undefined,
      excludeId: exclude_id || undefined,
    });

    return NextResponse.json({
      barcode: barcodeValidation,
      sku: skuValidation,
      duplicity: duplicityCheck,
      is_clean:
        barcodeValidation.valid &&
        (!sku || skuValidation.isValid) &&
        !duplicityCheck.hasExactDuplicate &&
        !duplicityCheck.hasSimilarProduct,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao validar produto' },
      { status: err?.message?.includes('Acesso negado') ? 403 : 500 }
    );
  }
}
