import { Module } from '@nestjs/common';
import { WorkerService } from './worker.service';
import { PrismaService } from './prisma.service';
import { MongoService } from './mongo.service';

@Module({
  imports: [],
  providers: [WorkerService, PrismaService, MongoService],
})
export class AppModule {}
