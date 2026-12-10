export interface PaymentLinkRequest {
  amountPaise: number;
  reference: string;
  description: string;
  callbackUrl?: string;
}

export interface CreatedProviderPaymentLink {
  provider: 'RAZORPAY' | 'UPI_DEMO';
  providerLinkId: string;
  shortUrl: string;
  status: string;
}

export interface PaymentVerification {
  providerPaymentId: string;
  providerReference: string;
  amountPaise: number;
  status: 'captured' | 'authorized' | 'failed' | 'pending';
}

export interface PaymentProvider {
  createPaymentLink(request: PaymentLinkRequest): Promise<CreatedProviderPaymentLink>;
  verifyPaymentStatus(providerPaymentId: string): Promise<PaymentVerification | null>;
}
