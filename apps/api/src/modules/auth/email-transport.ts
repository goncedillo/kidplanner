import { Injectable } from '@nestjs/common';
import type { AuthConfig } from './auth.config';

export interface OtpEmail {
  to: string;
  code: string;
}

export interface EmailTransport {
  sendOtp(message: OtpEmail): Promise<void>;
}

export const EMAIL_TRANSPORT = Symbol('EMAIL_TRANSPORT');

@Injectable()
export class ScalewayEmailTransport implements EmailTransport {
  constructor(private readonly config: AuthConfig) {}

  async sendOtp(message: OtpEmail): Promise<void> {
    // D-29: Scaleway TEM is called over HTTPS without a provider SDK.
    const response = await fetch(this.config.temEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.temToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: { email: this.config.temSender },
        to: [{ email: message.to }],
        subject: 'Tu código de acceso a KidPlanner',
        text: `Tu código de acceso es ${message.code}. Caduca en 5 minutos.`,
      }),
    });

    if (!response.ok) {
      throw new Error(`TEM request failed with status ${response.status}`);
    }
  }
}
