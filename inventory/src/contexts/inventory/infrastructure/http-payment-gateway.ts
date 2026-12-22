import jwt from 'jsonwebtoken';
import { fetchWithRetry } from '../../../infrastructure/http/fetch-with-retry.js';
import type { PaymentGateway, PaymentRequest, PaymentResult } from '../domain/payment-gateway.js';

export interface HttpPaymentOptions {
  baseUrl: string;
  jwtSecret: string;
  jwtIssuer: string;
  timeoutMs: number;
  retries: number;
  backoffMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Appelle POST {PAYMENT_URL}/api/v1/payments avec un JWT de service signé par inventory.
 * Payment est idempotent sur (referenceId, userId) : les nouvelles tentatives sont sans risque.
 */
export class HttpPaymentGateway implements PaymentGateway {
  constructor(private readonly options: HttpPaymentOptions) {}

  async pay(request: PaymentRequest): Promise<PaymentResult> {
    const { baseUrl, jwtSecret, jwtIssuer, ...retryOptions } = this.options;
    const token = jwt.sign({ role: 'user' }, jwtSecret, {
      subject: request.userId,
      issuer: jwtIssuer,
      algorithm: 'HS256',
      expiresIn: 300,
    });
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    if (request.requestId) headers['X-Request-Id'] = request.requestId;

    const body: Record<string, unknown> = {
      referenceId: request.orderId,
      amountCents: request.amount,
      currency: 'EUR',
    };
    if (request.simulate) body.simulate = request.simulate;

    const res = await fetchWithRetry(
      `${baseUrl}/api/v1/payments`,
      { method: 'POST', headers, body: JSON.stringify(body) },
      retryOptions
    );
    if (!res.ok) throw new Error(`Payment a répondu ${res.status}`);
    const data = (await res.json()) as { id: string; status: 'SUCCEEDED' | 'FAILED' };
    return { id: data.id, status: data.status };
  }
}
