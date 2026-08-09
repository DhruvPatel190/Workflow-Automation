import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Workflow {
  @Field(() => ID)
  id: string;

  @Field()
  workspaceId: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Boolean)
  isActive: boolean;
}
