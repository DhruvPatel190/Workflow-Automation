import { Worker, Queue } from 'bullmq';
import { Kafka } from 'kafkajs';
import IORedis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6380';
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

const kafka = new Kafka({
  clientId: 'scheduler-service',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
});
const producer = kafka.producer();

const QUEUE_NAME = 'workflow-scheduler';

async function bootstrap() {
  await producer.connect();
  console.log('Scheduler connected to Kafka');

  const schedulerQueue = new Queue(QUEUE_NAME, { connection });
  
  // A worker to process the scheduled jobs
  const worker = new Worker(
    QUEUE_NAME,
    async (job: any) => {
      const { workflowId, payload } = job.data;
      const executionId = uuidv4();
      
      console.log(`[SCHEDULER] Triggering scheduled workflow ${workflowId} (Exec: ${executionId})`);
      
      await producer.send({
        topic: 'platform.webhooks.inbound',
        messages: [
          {
            key: workflowId,
            value: JSON.stringify({
              executionId,
              workflowId,
              body: payload || 'Scheduled Trigger',
              headers: { source: 'scheduler' },
              receivedAt: new Date().toISOString(),
            }),
          },
        ],
      });
    },
    { connection }
  );

  worker.on('completed', (job: any) => {
    console.log(`Job ${job.id} completed!`);
  });

  worker.on('failed', (job: any, err: any) => {
    console.error(`Job ${job?.id} failed:`, err);
  });

  console.log('Scheduler Service started.');
  
  // Example usage (mock schedule setup):
  // await schedulerQueue.add('cron-trigger', { workflowId: 'my-wf-1' }, {
  //   repeat: { pattern: '0 * * * *' } // Every hour
  // });
}

bootstrap().catch(console.error);
