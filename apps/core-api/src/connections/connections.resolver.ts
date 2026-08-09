import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { Connection } from './connection.model';
import { ConnectionsService } from './connections.service';
import { UseGuards } from '@nestjs/common';
import { WorkspaceRolesGuard } from '../auth/workspace-roles.guard';

@Resolver(() => Connection)
export class ConnectionsResolver {
  constructor(private connectionsService: ConnectionsService) {}

  @Query(() => [Connection])
  async getConnections(@Args('workspaceId') workspaceId: string): Promise<Connection[]> {
    return this.connectionsService.getConnections(workspaceId);
  }

  @Mutation(() => Connection)
  async createConnection(
    @Args('workspaceId') workspaceId: string,
    @Args('integrationType') integrationType: string,
    @Args('rawCredentials') rawCredentials: string,
  ): Promise<Connection> {
    return this.connectionsService.createConnection(workspaceId, integrationType, rawCredentials);
  }

  @Mutation(() => Boolean)
  async deleteConnection(
    @Args('connectionId') connectionId: string,
    @Args('workspaceId') workspaceId: string,
  ): Promise<boolean> {
    return this.connectionsService.deleteConnection(connectionId, workspaceId);
  }
}
