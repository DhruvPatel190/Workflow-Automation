import { Injectable } from '@nestjs/common';
import { MongoService, IExecutionLog } from './mongo.service';

@Injectable()
export class ExecutionsService {
  constructor(private mongoService: MongoService) {}

  async getExecutions(workflowId: string): Promise<IExecutionLog[]> {
    return this.mongoService.ExecutionLog.find({ workflowId }).sort({ startedAt: -1 }).exec();
  }
}
