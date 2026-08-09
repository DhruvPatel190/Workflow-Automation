import { Resolver, Subscription, Args, Query } from '@nestjs/graphql';
import { Inject } from '@nestjs/common';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import { ExecutionUpdate } from './executions.model';
import { ExecutionsService } from './executions.service';

@Resolver()
export class ExecutionsResolver {
  constructor(
    @Inject('PUB_SUB') private pubSub: RedisPubSub,
    private executionsService: ExecutionsService,
  ) {}

  @Query(() => [ExecutionUpdate])
  async getExecutions(@Args('workflowId') workflowId: string) {
    const logs = await this.executionsService.getExecutions(workflowId);
    return logs.map(l => ({
      executionId: l.executionId,
      workflowId: l.workflowId,
      status: l.status,
      stepResults: l.stepResults
    }));
  }

  @Subscription(() => ExecutionUpdate, {
    filter: (payload, variables) => {
      return payload.executionUpdated.workflowId === variables.workflowId;
    },
  })
  executionUpdated(@Args('workflowId') workflowId: string) {
    return this.pubSub.asyncIterator('EXECUTION_UPDATED');
  }
}
