import { Injectable, OnModuleInit } from '@nestjs/common';
import { Kafka } from 'kafkajs';
import Redis from 'ioredis';
import { PrismaService } from './prisma.service';
import { MongoService } from './mongo.service';

@Injectable()
export class WorkerService implements OnModuleInit {
  private kafka = new Kafka({
    clientId: 'execution-worker',
    brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
  });
  private consumer = this.kafka.consumer({ groupId: 'workflow-execution-group' });
  private producer = this.kafka.producer();
  private redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6380');

  constructor(
    private readonly prisma: PrismaService,
    private readonly mongoService: MongoService
  ) {}

  async onModuleInit() {
    await this.producer.connect();
    await this.consumer.connect();
    await this.consumer.subscribe({ topic: 'platform.webhooks.inbound', fromBeginning: false });
    await this.consumer.subscribe({ topic: 'platform.actions.results', fromBeginning: false });
    await this.consumer.subscribe({ topic: 'platform.executions.logs', fromBeginning: false });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          if (topic === 'platform.webhooks.inbound') {
            await this.handleWebhookTrigger(message.value?.toString());
          } else if (topic === 'platform.actions.results') {
            await this.handleActionResult(message.value?.toString());
          } else if (topic === 'platform.executions.logs') {
            await this.handleExecutionLog(message.value?.toString());
          }
        } catch (error) {
          console.error(`Error processing message from ${topic}:`, error);
        }
      },
    });
  }

  private async handleWebhookTrigger(payloadStr?: string) {
    if (!payloadStr) return;
    const payload = JSON.parse(payloadStr);
    const { workflowId, executionId, body, headers } = payload;
    
    console.log(`[EXEC] Starting execution ${executionId} for workflow ${workflowId}`);

    // Fetch the latest published version of the workflow
    const version = await this.prisma.workflowVersion.findFirst({
      where: { workflowId, isPublished: true },
      orderBy: { version: 'desc' },
      include: { nodes: true, edges: true }
    });

    if (!version) {
      console.warn(`[EXEC] No published version found for workflow ${workflowId}`);
      return;
    }

    // Identify the trigger node (assuming one trigger node for simplicity)
    const triggerNode = version.nodes.find(n => n.type === 'trigger' || n.type.startsWith('trigger_'));
    if (!triggerNode) {
      console.warn(`[EXEC] No trigger node found for workflow ${workflowId}`);
      return;
    }

    // Initialize execution state in Redis
    const initialState = {
      workflowId,
      versionId: version.id,
      status: 'RUNNING',
      stepResults: {
        [triggerNode.id]: {
          status: 'SUCCESS',
          output: { body, headers }
        }
      },
      startedAt: new Date().toISOString(),
    };
    await this.redis.set(`execution:${executionId}`, JSON.stringify(initialState));
    await this.redis.publish('EXECUTION_UPDATED', JSON.stringify({
      executionUpdated: { executionId, workflowId, status: 'RUNNING', stepResults: initialState.stepResults }
    }));

    // Traverse DAG: Find the next node connected from the trigger
    const outgoingEdges = version.edges.filter(e => e.sourceId === triggerNode.id);
    for (const edge of outgoingEdges) {
      await this.queueNodeExecution(executionId, edge.targetId, version.nodes, version.edges);
    }
  }

  private async queueNodeExecution(executionId: string, nodeId: string, nodes: any[], edges: any[]) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    console.log(`[EXEC] Queueing node ${nodeId} (${node.type}) for execution ${executionId}`);
    
    // Check if dependencies are met (for joining branches). Simple check: all incoming edges must have results.
    // We'll skip complex join logic for now and just execute.
    
    // Simulate execution (In a real system, you'd lookup the plugin by node.type and execute it)
    await this.executeActionNode(executionId, node, nodes, edges);
  }

  private async executeActionNode(executionId: string, node: any, nodes: any[], edges: any[]) {
    // 1. Fetch current state to get previous outputs
    const stateStr = await this.redis.get(`execution:${executionId}`);
    if (!stateStr) return;
    const state = JSON.parse(stateStr);

    console.log(`[EXEC] Executing ${node.type} (${node.id})`);
    
    try {
      let result = { success: true, data: {} };
      let outgoingHandles: string[] = []; // Used for branching

    // Sprint 32 & 33: Conditional Branching & Loops Logic
    if (node.type === 'condition') {
      const conditionMet = Math.random() > 0.5; // Simulate evaluation
      result.data = { conditionMet };
      outgoingHandles = conditionMet ? ['true'] : ['false'];
      console.log(`[EXEC] Condition evaluated to ${conditionMet}`);
    } else {
      // Simulate generic action execution
      result.data = { status: 200, message: 'Simulated success' };
    }

    // 2. Update state
    state.stepResults[node.id] = {
      status: 'SUCCESS',
      output: result,
      executedAt: new Date().toISOString()
    };
    await this.redis.set(`execution:${executionId}`, JSON.stringify(state));
    await this.redis.publish('EXECUTION_UPDATED', JSON.stringify({
      executionUpdated: { executionId: executionId, workflowId: state.workflowId, status: 'RUNNING', stepResults: state.stepResults }
    }));

    // 3. Traverse to next nodes
    let outgoingEdges = edges.filter(e => e.sourceId === node.id);
    
    // Filter edges based on branching handles if this node branched
    if (outgoingHandles.length > 0) {
      outgoingEdges = outgoingEdges.filter(e => outgoingHandles.includes(e.sourceHandle));
    }

    if (outgoingEdges.length === 0) {
      // Reached the end of a branch
      state.status = 'COMPLETED';
      state.completedAt = new Date().toISOString();
      await this.redis.set(`execution:${executionId}`, JSON.stringify(state));
      await this.redis.publish('EXECUTION_UPDATED', JSON.stringify({
        executionUpdated: { executionId: executionId, workflowId: state.workflowId, status: 'COMPLETED', stepResults: state.stepResults }
      }));
      console.log(`[EXEC] Execution ${executionId} COMPLETED`);
      
      // Emit to a logging/analytics topic (Sprint 26)
      await this.producer.send({
        topic: 'platform.executions.logs',
        messages: [{ key: executionId, value: JSON.stringify(state) }]
      });
    } else {
      for (const edge of outgoingEdges) {
        await this.queueNodeExecution(executionId, edge.targetId, nodes, edges);
      }
    }
    } catch (error) {
      console.error(`[EXEC] Error executing node ${node.id}:`, error);
      
      // Sprint 34: DLQ & Retries
      const attempt = (state.stepResults[node.id]?.attempt || 0) + 1;
      if (attempt < 3) {
        console.log(`[EXEC] Retrying node ${node.id} (Attempt ${attempt})`);
        state.stepResults[node.id] = { attempt, status: 'RETRYING' };
        await this.redis.set(`execution:${executionId}`, JSON.stringify(state));
        setTimeout(() => this.queueNodeExecution(executionId, node.id, nodes, edges), 5000); // Backoff
      } else {
        console.log(`[EXEC] Node ${node.id} failed after 3 attempts. Moving to DLQ.`);
        state.status = 'FAILED';
        state.stepResults[node.id] = { status: 'FAILED', error: error.message };
        state.completedAt = new Date().toISOString();
        
        await this.redis.set(`execution:${executionId}`, JSON.stringify(state));
        await this.redis.publish('EXECUTION_UPDATED', JSON.stringify({
          executionUpdated: { executionId: executionId, workflowId: state.workflowId, status: 'FAILED', stepResults: state.stepResults }
        }));
        
        await this.producer.send({
          topic: 'platform.executions.dlq',
          messages: [{ key: executionId, value: JSON.stringify(state) }]
        });
      }
    }
  }

  private async handleActionResult(payloadStr?: string) {
    // Left for distributed async actions where the worker pauses and resumes later
  }

  private async handleExecutionLog(payloadStr?: string) {
    if (!payloadStr) return;
    const payload = JSON.parse(payloadStr);
    console.log(`[LOGS] Persisting execution ${payload.executionId} to MongoDB`);
    
    await this.mongoService.ExecutionLog.create({
      executionId: payload.executionId || 'unknown',
      workflowId: payload.workflowId,
      versionId: payload.versionId,
      status: payload.status,
      stepResults: payload.stepResults,
      startedAt: new Date(payload.startedAt || Date.now()),
      completedAt: new Date(payload.completedAt || Date.now()),
    });
  }
}
