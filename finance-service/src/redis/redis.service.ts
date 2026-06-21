import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * RedisService — pub/sub + caching helper for FinanceService.
 * Used to broadcast finance events (budget.created/updated/deleted).
 */
@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private subscriber: Redis;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const host = this.config.get<string>('finance.redis.host');
    const port = this.config.get<number>('finance.redis.port');

    this.client = new Redis({ host, port });
    this.subscriber = new Redis({ host, port });

    this.client.on('connect', () =>
      this.logger.log(`Redis client connected to ${host}:${port}`),
    );
    this.client.on('error', (err) =>
      this.logger.error(`Redis client error: ${err.message}`),
    );
    this.subscriber.on('connect', () =>
      this.logger.log(`Redis subscriber connected to ${host}:${port}`),
    );
    this.subscriber.on('error', (err) =>
      this.logger.error(`Redis subscriber error: ${err.message}`),
    );
  }

  async publish(channel: string, message: string): Promise<number> {
    return this.client.publish(channel, message);
  }

  async subscribe(
    channel: string,
    callback: (message: string) => void,
  ): Promise<void> {
    await this.subscriber.subscribe(channel);
    this.subscriber.on('message', (ch, msg) => {
      if (ch === channel) callback(msg);
    });
  }

  getClient(): Redis {
    return this.client;
  }
}