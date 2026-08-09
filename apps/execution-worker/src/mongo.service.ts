import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import mongoose, { Model, Document } from 'mongoose';

export interface IExecutionLog extends Document {
  executionId: string;
  workflowId: string;
  versionId: string;
  status: string;
  stepResults: Record<string, any>;
  startedAt: Date;
  completedAt: Date;
}

const ExecutionLogSchema = new mongoose.Schema({
  executionId: { type: String, required: true, index: true },
  workflowId: { type: String, required: true, index: true },
  versionId: { type: String, required: true },
  status: { type: String, required: true },
  stepResults: { type: mongoose.Schema.Types.Mixed },
  startedAt: { type: Date, required: true },
  completedAt: { type: Date },
});

@Injectable()
export class MongoService implements OnModuleInit, OnModuleDestroy {
  public ExecutionLog: Model<IExecutionLog>;

  async onModuleInit() {
    const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017/workflow_logs';
    await mongoose.connect(mongoUrl);
    console.log('Connected to MongoDB');
    this.ExecutionLog = mongoose.model<IExecutionLog>('ExecutionLog', ExecutionLogSchema);
  }

  async onModuleDestroy() {
    await mongoose.disconnect();
  }
}
