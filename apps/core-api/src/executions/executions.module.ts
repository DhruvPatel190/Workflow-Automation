import { Module } from '@nestjs/common';
import { ExecutionsResolver } from './executions.resolver';
import { ExecutionsService } from './executions.service';
import { MongoService } from './mongo.service';

@Module({
  providers: [ExecutionsResolver, ExecutionsService, MongoService],
})
export class ExecutionsModule {}
