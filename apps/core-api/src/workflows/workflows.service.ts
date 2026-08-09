import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Workflow } from './workflow.model';

const prisma = new PrismaClient();

@Injectable()
export class WorkflowsService {
  async getWorkflows(workspaceId: string): Promise<Workflow[]> {
    const list = await prisma.workflow.findMany({
      where: { workspaceId },
    });
    return list.map(w => ({ ...w, description: w.description ?? undefined }));
  }

  async createWorkflow(workspaceId: string, name: string, description?: string): Promise<Workflow> {
    const created = await prisma.workflow.create({
      data: {
        workspaceId,
        name,
        description,
        isActive: false,
      },
    });
    return { ...created, description: created.description ?? undefined };
  }

  async saveWorkflowVersion(workflowId: string, nodes: any[], edges: any[]) {
    const latest = await prisma.workflowVersion.findFirst({
      where: { workflowId },
      orderBy: { version: 'desc' }
    });
    const newVersionNum = latest ? latest.version + 1 : 1;

    return prisma.workflowVersion.create({
      data: {
        workflowId,
        version: newVersionNum,
        isPublished: true,
        nodes: {
          create: nodes.map(n => ({
            id: n.id,
            type: n.type,
            positionX: n.positionX,
            positionY: n.positionY,
            data: JSON.parse(n.data)
          }))
        },
        edges: {
          create: edges.map(e => ({
            id: e.id,
            sourceId: e.sourceId,
            targetId: e.targetId,
            sourceHandle: e.sourceHandle,
            targetHandle: e.targetHandle,
          }))
        }
      }
    });
  }
}
