import crypto from 'crypto';

const SESSION_SECRET_KEY = process.env.SESSION_SECRET || 'omnistock_saas_secure_cookie_hmac_secret_2026_distribuidora';
const SCRYPT_SALT_LEN = 16;
const SCRYPT_KEY_LEN = 64;

/**
 * Assina um payload Base64 com HMAC-SHA256
 */
export function signTokenPayload(payloadBase64: string): string {
  const hmac = crypto.createHmac('sha256', SESSION_SECRET_KEY);
  hmac.update(payloadBase64);
  const signature = hmac.digest('base64url');
  return `${payloadBase64}.${signature}`;
}

/**
 * Valida a integridade do token assinado utilizando timingSafeEqual
 */
export function verifyAndExtractPayload(token: string): string | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) {
    // Compatibilidade transitória: token legado sem assinatura (apenas se for Base64 válido e temporário)
    return null;
  }

  const [payloadBase64, providedSig] = parts;

  const hmac = crypto.createHmac('sha256', SESSION_SECRET_KEY);
  hmac.update(payloadBase64);
  const expectedSig = hmac.digest('base64url');

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  return payloadBase64;
}

/**
 * Gera hash criptográfico scrypt para senhas e PINs
 * Formato: scrypt$<salt_hex>$<derived_key_hex>
 */
export function hashCredential(plainText: string): string {
  const salt = crypto.randomBytes(SCRYPT_SALT_LEN).toString('hex');
  const derivedKey = crypto.scryptSync(plainText, salt, SCRYPT_KEY_LEN);
  return `scrypt$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Verifica se uma credencial informada confere com o hash armazenado
 * Suporta hashes em formato scrypt e migração transparente de credenciais legadas
 */
export function verifyCredential(plainText: string, storedHashOrPlain: string | undefined): boolean {
  if (!storedHashOrPlain || !plainText) return false;

  if (storedHashOrPlain.startsWith('scrypt$')) {
    const parts = storedHashOrPlain.split('$');
    if (parts.length !== 3) return false;

    const salt = parts[1];
    const originalHash = parts[2];

    const derivedKey = crypto.scryptSync(plainText, salt, SCRYPT_KEY_LEN);
    const originalBuf = Buffer.from(originalHash, 'hex');

    if (derivedKey.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedKey, originalBuf);
  }

  // Comparação segura contra timing attacks para credenciais legadas em texto plano
  const a = Buffer.from(plainText);
  const b = Buffer.from(storedHashOrPlain);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifica se a credencial armazenada precisa ser atualizada para o formato scrypt seguro
 */
export function needsRehash(storedHashOrPlain: string | undefined): boolean {
  if (!storedHashOrPlain) return false;
  return !storedHashOrPlain.startsWith('scrypt$');
}
