import { InputType, Field, Float } from '@nestjs/graphql';

@InputType()
export class NodeInput {
  @Field()
  id: string;
  @Field()
  type: string;
  @Field(() => Float)
  positionX: number;
  @Field(() => Float)
  positionY: number;
  @Field()
  data: string;
}

@InputType()
export class EdgeInput {
  @Field()
  id: string;
  @Field()
  sourceId: string;
  @Field()
  targetId: string;
  @Field({ nullable: true })
  sourceHandle?: string;
  @Field({ nullable: true })
  targetHandle?: string;
}
