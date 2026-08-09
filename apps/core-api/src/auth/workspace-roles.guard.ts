import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

@Injectable()
export class WorkspaceRolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.get<string[]>('roles', context.getHandler());
    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const workspaceId = request.params.workspaceId || request.body.workspaceId;

    if (!user || !workspaceId) {
      throw new ForbiddenException('Workspace ID required');
    }

    const userWorkspace = await prisma.userWorkspace.findUnique({
      where: {
        userId_workspaceId: {
          userId: user.userId,
          workspaceId: workspaceId,
        },
      },
    });

    if (!userWorkspace) {
      throw new ForbiddenException('You do not belong to this workspace');
    }

    if (!requiredRoles.includes(userWorkspace.role)) {
      throw new ForbiddenException('Insufficient permissions for this workspace');
    }

    return true;
  }
}
