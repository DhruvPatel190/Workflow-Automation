import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { Workflow } from './workflow.model';
import { WorkflowsService } from './workflows.service';
import { UseGuards } from '@nestjs/common';
import { JwtStrategy } from '../auth/jwt.strategy';
import { WorkspaceRolesGuard } from '../auth/workspace-roles.guard';
import { WorkflowVersion } from './workflow-version.model';
import { NodeInput, EdgeInput } from './workflow-version.input';

@Resolver(() => Workflow)
export class WorkflowsResolver {
  constructor(private workflowsService: WorkflowsService) {}

  @Query(() => [Workflow])
  async getWorkflows(@Args('workspaceId') workspaceId: string): Promise<Workflow[]> {
    return this.workflowsService.getWorkflows(workspaceId);
  }

  @Mutation(() => Workflow)
  async createWorkflow(
    @Args('workspaceId') workspaceId: string,
    @Args('name') name: string,
    @Args({ name: 'description', nullable: true }) description?: string,
  ): Promise<Workflow> {
    return this.workflowsService.createWorkflow(workspaceId, name, description);
  }

  @Mutation(() => WorkflowVersion)
  async saveWorkflowVersion(
    @Args('workflowId') workflowId: string,
    @Args({ name: 'nodes', type: () => [NodeInput] }) nodes: NodeInput[],
    @Args({ name: 'edges', type: () => [EdgeInput] }) edges: EdgeInput[],
  ): Promise<WorkflowVersion> {
    return this.workflowsService.saveWorkflowVersion(workflowId, nodes, edges);
  }
}
