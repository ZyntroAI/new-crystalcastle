export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

export const REDIS_DEFAULT_TTL = 300;

export const REDIS_KEY_PREFIX = 'crystalcastle';

export const REDIS_EVENTS = {
  CONNECT: 'connect',
  READY: 'ready',
  ERROR: 'error',
  CLOSE: 'close',
  RECONNECTING: 'reconnecting',
} as const;
