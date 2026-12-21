import { ConfigService } from '@nestjs/config';

export interface RedisConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db: number;
  connectTimeout: number;
  maxRetriesPerRequest: number;
  tls: boolean;
}

export function getRedisConfig(
  config: ConfigService,
): RedisConfig {
  return {
    host: config.get<string>('REDIS_HOST', 'localhost'),
    port: config.get<number>('REDIS_PORT', 6379),
    username: config.get<string>('REDIS_USERNAME'),
    password: config.get<string>('REDIS_PASSWORD'),
    db: config.get<number>('REDIS_DB', 0),
    connectTimeout: 10000,
    maxRetriesPerRequest: 3,
    tls: config.get<string>('REDIS_TLS') === 'true',
  };
}
