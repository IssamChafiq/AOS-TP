export interface PaymentRequest {
  orderId: string;
  userId: string;
  amount: number;
  simulate?: string;
  requestId?: string;
}

export interface PaymentResult {
  id: string;
  status: 'SUCCEEDED' | 'FAILED';
}

// Port : appelle le service payment (lance une erreur s'il est injoignable)
export interface PaymentGateway {
  pay(request: PaymentRequest): Promise<PaymentResult>;
}
