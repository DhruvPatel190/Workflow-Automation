import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class WorkflowVersion {
  @Field(() => ID)
  id: string;

  @Field()
  workflowId: string;

  @Field(() => Int)
  version: number;

  @Field(() => Boolean)
  isPublished: boolean;
}
