import { ObjectType, Field, ID } from '@nestjs/graphql';
import GraphQLJSON from 'graphql-type-json';

@ObjectType()
export class ExecutionUpdate {
  @Field(() => ID)
  executionId: string;

  @Field()
  workflowId: string;

  @Field()
  status: string;

  @Field(() => GraphQLJSON, { nullable: true })
  stepResults?: any;
}
