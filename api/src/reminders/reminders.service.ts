import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { AuthUser } from '../auth/auth-user';
import { daysBetween, today, toLocalDate } from '../common/dates';
import type {
  Motorcycle,
  PushSubscription,
  SentReminder,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { NextDue } from '../schedule/next-due';
import { ScheduleService } from '../schedule/schedule.service';
import type { PushSubscriptionDto } from './dto/push.dto';
import { PushSender } from './push-sender';

const TIME_ZONE = 'Europe/Ljubljana';
/** Isti opomnik (motocikel, poseg in stanje) se ponovi šele po toliko dneh. */
const REPEAT_DAYS = 7;

@Injectable()
export class RemindersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RemindersService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly schedule: ScheduleService,
    private readonly sender: PushSender,
  ) {}

  /** Brskalnik ima eno naročnino; ob prijavi drugega lastnika preide nanj. */
  async subscribe(user: AuthUser, dto: PushSubscriptionDto): Promise<void> {
    const { endpoint, keys } = dto;
    const data = { userId: user.id, p256dh: keys.p256dh, auth: keys.auth };
    await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, ...data },
      update: data,
    });
  }

  /** Nadomesti zamujeno pošiljanje, če strežnik ob 7.00 ni tekel. */
  onApplicationBootstrap(): void {
    if (isDaytime(new Date())) void this.sendDaily();
  }

  @Cron('0 7 * * *', { timeZone: TIME_ZONE })
  async sendDaily(): Promise<void> {
    if (this.running || !this.sender.publicKey) return;
    this.running = true;
    try {
      await this.sendDue();
    } catch (error) {
      this.logger.error('Pošiljanje opomnikov ni uspelo.', error);
    } finally {
      this.running = false;
    }
  }

  /** Vsakemu motociklu s posegi, ki so na vrsti, pošlje eno obvestilo. */
  async sendDue(): Promise<void> {
    const motorcycles = await this.prisma.motorcycle.findMany({
      where: { owner: { pushSubscriptions: { some: {} } } },
      include: {
        owner: { select: { pushSubscriptions: true } },
        reminders: true,
      },
    });
    const schedules = await this.schedule.compute(motorcycles);
    for (const { owner, reminders, ...motorcycle } of motorcycles) {
      const due = (schedules.get(motorcycle.id) ?? []).filter(
        (item) => item.status !== 'OK' && !wasSentRecently(item, reminders),
      );
      if (due.length > 0) {
        await this.notify(motorcycle, due, owner.pushSubscriptions);
      }
    }
  }

  private async notify(
    motorcycle: Motorcycle,
    due: NextDue[],
    subscriptions: PushSubscription[],
  ): Promise<void> {
    const message = {
      title: `${motorcycle.make} ${motorcycle.model}`,
      body: describe(due),
      path: `/motocikli/${motorcycle.id}`,
    };
    const results = await Promise.all(
      subscriptions.map((to) => this.sender.send(to, message)),
    );

    const gone = subscriptions.filter((_, i) => results[i] === 'gone');
    if (gone.length > 0) {
      await this.prisma.pushSubscription.deleteMany({
        where: { id: { in: gone.map(({ id }) => id) } },
      });
    }
    // Ob neuspehu ostane nezapisano in se ponovi naslednji dan.
    if (!results.includes('sent')) return;
    const sentAt = new Date();
    await this.prisma.$transaction(
      due.map(({ serviceTypeId, status }) => {
        const key = { motorcycleId: motorcycle.id, serviceTypeId, status };
        return this.prisma.sentReminder.upsert({
          where: { motorcycleId_serviceTypeId_status: key },
          create: { ...key, sentAt },
          update: { sentAt },
        });
      }),
    );
  }
}

function wasSentRecently(due: NextDue, reminders: SentReminder[]): boolean {
  return reminders.some(
    ({ serviceTypeId, status, sentAt }) =>
      serviceTypeId === due.serviceTypeId &&
      status === due.status &&
      daysBetween(toLocalDate(sentAt), today()) < REPEAT_DAYS,
  );
}

/** Npr. »Čez rok: Zavorna tekočina« in v novi vrstici »Kmalu: Svečke«. */
function describe(due: NextDue[]): string {
  const names = (status: NextDue['status']) =>
    due.filter((item) => item.status === status).map(({ name }) => name);
  return [
    ['Čez rok', names('OVERDUE')] as const,
    ['Kmalu', names('SOON')] as const,
  ]
    .filter(([, list]) => list.length > 0)
    .map(([label, list]) => `${label}: ${list.join(', ')}`)
    .join('\n');
}

/** Med 7.00 in 21.00 po slovenskem času. */
export function isDaytime(moment: Date): boolean {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: TIME_ZONE,
    }).format(moment),
  );
  return hour >= 7 && hour < 21;
}
