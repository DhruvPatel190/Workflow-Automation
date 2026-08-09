import { Global, Module } from '@nestjs/common';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import Redis from 'ioredis';

@Global()
@Module({
  providers: [
    {
      provide: 'PUB_SUB',
      useFactory: () => {
        const options = {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
        };
        return new RedisPubSub({
          publisher: new Redis(options) as any,
          subscriber: new Redis(options) as any,
        });
      },
    },
  ],
  exports: ['PUB_SUB'],
})
export class PubSubModule {}
