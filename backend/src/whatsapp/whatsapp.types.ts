export interface WhatsappTextMessage {
  from: string;
  type: string;
  text?: {
    body?: string;
  };
}

export interface WhatsappWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: WhatsappTextMessage[];
      };
    }>;
  }>;
}