/**
 * n8n-trial-notifier.ts
 * 
 * Serviço de integração com o Agente de Operações no Telegram via n8n.
 * Dispara automaticamente uma notificação executiva no Telegram do Guilherme
 * toda vez que um trial de 14 dias for ativado no OmniStock.
 */

export interface TrialNotificationPayload {
  name: string;
  email: string;
  companyName: string;
  phone?: string;
  cnpj?: string;
  cidade?: string;
  estado?: string;
  plan?: string;
  trialDays?: number;
  tenantId?: string;
}

export async function notifyN8nTrialActivated(payload: TrialNotificationPayload): Promise<boolean> {
  const primaryWebhookUrl = process.env.N8N_TRIAL_WEBHOOK_URL || 'https://n8n.vps11592.panel.icontainer.run/webhook/omnistock-trial';
  const fallbackWebhookUrl = 'https://n8n.vps11592.panel.icontainer.run/webhook/trial-ativado';

  const bodyData = {
    system: 'OmniStock',
    ownerName: payload.name.trim(),
    name: payload.name.trim(),
    email: payload.email.toLowerCase().trim(),
    distributorName: payload.companyName.trim(),
    companyName: payload.companyName.trim(),
    phone: payload.phone || '',
    cnpj: payload.cnpj || '',
    cidade: payload.cidade || '',
    estado: payload.estado || '',
    plan: payload.plan || 'Plano Pro 14 Dias (Acesso Total)',
    trialDays: payload.trialDays || 14,
    tenantId: payload.tenantId || '',
    activatedAt: new Date().toISOString()
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(primaryWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'OmniStock-Notifier/1.0'
      },
      body: JSON.stringify(bodyData),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (res.ok) {
      console.log(`[n8n-trial-notifier] Notificação de trial enviada com sucesso ao Telegram via n8n (${payload.email})`);
      return true;
    } else {
      console.warn(`[n8n-trial-notifier] Webhook primário retornou status ${res.status}. Tentando webhook fallback...`);
      const fallbackRes = await fetch(fallbackWebhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyData)
      });
      return fallbackRes.ok;
    }
  } catch (error: any) {
    // Falha silenciosa para nunca interromper a experiência do usuário
    console.error('[n8n-trial-notifier] Erro ao disparar webhook de trial:', error.message);
    
    // Tenta fallback em caso de erro de rede no primário
    try {
      await fetch(fallbackWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
    } catch {
      // silencioso
    }
    return false;
  }
}
