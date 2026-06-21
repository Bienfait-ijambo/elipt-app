import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * RedisService — thin wrapper around ioredis used for:
 *  - session storage (store issued JWTs / blacklist on logout)
 *  - pub/sub (broadcast auth events to other microservices)
 *
 * Implements OnModuleInit so the connection is established eagerly.
 */
@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private subscriber: Redis;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const host = this.config.get<string>('auth.redis.host');
    const port = this.config.get<number>('auth.redis.port');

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

  /** Store a session (e.g. issued JWT) with an optional TTL in seconds. */
  async setSession(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  /** Retrieve a session value. Returns null when missing/expired. */
  async getSession(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  /** Delete a session (logout / revocation). */
  async deleteSession(key: string): Promise<void> {
    await this.client.del(key);
  }

  /** Publish an event on a channel. */
  async publish(channel: string, message: string): Promise<number> {
    return this.client.publish(channel, message);
  }

  /** Subscribe to a channel with a callback. */
  async subscribe(
    channel: string,
    callback: (message: string) => void,
  ): Promise<void> {
    await this.subscriber.subscribe(channel);
    this.subscriber.on('message', (ch, msg) => {
      if (ch === channel) callback(msg);
    });
  }

  /** The underlying client (for advanced use). */
  getClient(): Redis {
    return this.client;
  }
}