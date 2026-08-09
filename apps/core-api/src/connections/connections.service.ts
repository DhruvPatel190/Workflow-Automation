import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { VaultService } from '../vault/vault.service';
import { Connection } from './connection.model';

const prisma = new PrismaClient();

@Injectable()
export class ConnectionsService {
  constructor(private vaultService: VaultService) {}

  async getConnections(workspaceId: string): Promise<Connection[]> {
    return prisma.connection.findMany({
      where: { workspaceId },
    });
  }

  async createConnection(workspaceId: string, integrationType: string, rawCredentials: string): Promise<Connection> {
    const encryptedCredentials = this.vaultService.encrypt(rawCredentials);
    
    return prisma.connection.create({
      data: {
        workspaceId,
        integrationType,
        encryptedCredentials,
      },
    });
  }

  async deleteConnection(connectionId: string, workspaceId: string): Promise<boolean> {
    await prisma.connection.delete({
      where: { id: connectionId, workspaceId },
    });
    return true;
  }
}
