import type { CreatePayment } from './create-payment.js';
import type { GetPayment } from './get-payment.js';
import type { ListPayments } from './list-payments.js';

export interface PaymentUseCases {
  createPayment: CreatePayment;
  getPayment: GetPayment;
  listPayments: ListPayments;
}
