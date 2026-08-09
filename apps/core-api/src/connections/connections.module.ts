import { Module } from '@nestjs/common';
import { ConnectionsService } from './connections.service';
import { ConnectionsResolver } from './connections.resolver';
import { VaultModule } from '../vault/vault.module';

@Module({
  imports: [VaultModule],
  providers: [ConnectionsService, ConnectionsResolver],
})
export class ConnectionsModule {}
