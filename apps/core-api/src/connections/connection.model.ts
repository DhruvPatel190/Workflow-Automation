import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class Connection {
  @Field(() => ID)
  id: string;

  @Field()
  workspaceId: string;

  @Field()
  integrationType: string;

  @Field()
  createdAt: Date;
}
