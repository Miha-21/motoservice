import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sendNotification, type VapidKeys, WebPushError } from 'web-push';
import type { PushSubscription } from '../generated/prisma/client';

export interface PushMessage {
  title: string;
  body: string;
  /** Pot v spletnem odjemalcu, ki se odpre ob kliku. */
  path: string;
}

/** `gone` pomeni, da je uporabnik obvestila v brskalniku izklopil. */
export type PushResult = 'sent' | 'gone' | 'failed';

const DAY_SECONDS = 24 * 60 * 60;

/** Pošilja obvestila po protokolu Web Push. Brez ključev je izklopljen. */
@Injectable()
export class PushSender {
  private readonly logger = new Logger(PushSender.name);
  private readonly vapid: (VapidKeys & { subject: string }) | null;

  constructor(config: ConfigService) {
    const publicKey = config.get<string>('VAPID_PUBLIC_KEY');
    const privateKey = config.get<string>('VAPID_PRIVATE_KEY');
    const subject = config.get<string>('VAPID_SUBJECT');
    this.vapid =
      publicKey && privateKey && subject
        ? { publicKey, privateKey, subject }
        : null;
  }

  get publicKey(): string | null {
    return this.vapid?.publicKey ?? null;
  }

  async send(to: PushSubscription, message: PushMessage): Promise<PushResult> {
    if (!this.vapid) return 'failed';
    try {
      await sendNotification(
        { endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } },
        JSON.stringify(message),
        { vapidDetails: this.vapid, TTL: DAY_SECONDS, timeout: 10_000 },
      );
      return 'sent';
    } catch (error) {
      const status =
        error instanceof WebPushError ? error.statusCode : undefined;
      if (status === 404 || status === 410) return 'gone';
      // Naslov naročnine je skrivnost, zato ga ne izpiše.
      this.logger.warn(`Obvestilo ni poslano (${status ?? String(error)}).`);
      return 'failed';
    }
  }
}
