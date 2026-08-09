import 'dotenv/config';
import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import Redis from 'ioredis';
import { Kafka } from 'kafkajs';

const app = express();
const port = process.env.PORT || 3002;

// Raw body parser for signature verification
app.use(express.raw({ type: 'application/json' }));

// Redis for idempotency and quick rate limiting
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6380');

// Kafka for event publishing
const kafka = new Kafka({
  clientId: 'webhook-ingestion',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
});
const producer = kafka.producer();

app.post('/v1/webhooks/:workflowId', async (req, res) => {
  const { workflowId } = req.params;
  const executionId = uuidv4();
  
  try {
    // 1. Idempotency Check (Optional but recommended if webhook providers retry heavily)
    const webhookId = req.headers['x-github-delivery'] || uuidv4(); // Provider specific
    const isDuplicate = await redis.set(`webhook:${workflowId}:${webhookId}`, '1', 'EX', 3600, 'NX');
    if (!isDuplicate) {
      return res.status(202).json({ message: 'Duplicate received, skipping.' });
    }

    // 2. Publish to Kafka
    await producer.send({
      topic: 'platform.webhooks.inbound',
      messages: [
        {
          key: workflowId, // Partition by workflowId to guarantee ordering for a specific workflow
          value: JSON.stringify({
            executionId,
            workflowId,
            headers: req.headers,
            body: req.body.toString('utf8'), // Raw string body
            receivedAt: new Date().toISOString(),
          }),
        },
      ],
    });

    // 3. Return 202 Accepted quickly
    res.status(202).json({
      message: 'Webhook received',
      executionId,
    });
  } catch (error) {
    console.error('Failed to ingest webhook', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

async function bootstrap() {
  await producer.connect();
  app.listen(port, () => {
    console.log(`Webhook Ingestion Service listening on port ${port}`);
  });
}

bootstrap().catch(console.error);
