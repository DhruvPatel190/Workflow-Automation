# Enterprise Workflow Automation Platform

An event-driven, microservice-based workflow automation platform (similar to Zapier or n8n) built for high throughput, real-time graph traversal, dynamic branching, and enterprise-grade observability.

---

## 📖 About the Project

The Enterprise Workflow Automation Platform allows users to visually design, publish, schedule, and execute automated event-driven workflows. It features a modern visual canvas builder, asynchronous event ingestion, stateful execution traversal, and real-time execution monitoring over WebSockets.

### Key Features
- **Visual Workflow Builder**: Interactive drag-and-drop node graph canvas built with React Flow.
- **Asynchronous Webhook Ingestion**: High-performance HTTP endpoint for webhook payload processing with Redis-based idempotency checks.
- **Event-Driven Architecture**: Decoupled microservices communicating asynchronously via Apache Kafka.
- **Headless Execution Engine**: Stateful graph traversal engine supporting conditional branching, loop iterators, exponential backoff retries, and Dead Letter Queues (DLQ).
- **CRON Scheduler**: BullMQ background scheduler service for time-based workflow triggers.
- **Credential Vault**: AES-256-GCM encrypted vault for securely storing workspace integration credentials.
- **Real-Time Observability**: Live execution status updates via GraphQL Subscriptions, MongoDB log aggregation, and Prometheus metrics endpoint.

---

## 🛠️ Tech Stack Used

### **Frontend**
- **Framework**: Next.js 16 (React 19, App Router)
- **Graph Canvas**: React Flow (`@xyflow/react`)
- **State Management**: Zustand
- **API Integration**: Apollo Client (`@apollo/client`), GraphQL Subscriptions (`graphql-ws`)
- **Styling**: TailwindCSS

### **Backend Microservices**
- **Core API**: NestJS, GraphQL (Apollo), Prisma v5 ORM, Passport JWT, `@nestjs/throttler` (Rate Limiting), `@willsoto/nestjs-prometheus` (Metrics)
- **Webhook Ingestion**: Express, Redis (`ioredis`), Kafka (`kafkajs`)
- **Execution Worker**: NestJS, Redis, MongoDB (`mongoose`), Kafka
- **Scheduler Service**: Node.js, BullMQ, Redis, Kafka

### **Databases & Event Bus**
- **Relational DB**: PostgreSQL 15 (Workspaces, Users, Workflows, Versions, Nodes, Edges, Connections)
- **Document DB**: MongoDB 6 (Historical Execution Logs & Step Outputs)
- **In-Memory Store**: Redis 7 (Runtime Node Execution States & BullMQ Queues)
- **Event Bus**: Apache Kafka & Zookeeper (Asynchronous Inter-Service Communication)
- **Proxy**: Squid Proxy

---

## 🚀 How to Run the Project

### Prerequisites
- **Node.js**: v18+
- **Docker Desktop**: Running with Linux containers / WSL2

---

### Step 1: Start Infrastructure (Docker Containers)

Run the following command in the project root to spin up PostgreSQL, Redis, MongoDB, Kafka, Zookeeper, and Squid Proxy:

```bash
docker-compose up -d
```

Verify that all containers are healthy:
```bash
docker-compose ps
```

> **Services & Ports**:
> - **PostgreSQL**: `localhost:5434` (User: `platform`, Password: `platform_password`, DB: `platform_db`)
> - **Redis**: `localhost:6380`
> - **MongoDB**: `localhost:27017` (User: `admin`, Password: `admin_password`)
> - **Apache Kafka**: `localhost:9092`

---

### Step 2: Push Database Schema & Generate Prisma Client

Initialize the PostgreSQL schema and generate the Prisma client:

```bash
cd libs/database
npx prisma db push
npx prisma generate
```

---

### Step 3: Start Microservices & Frontend

Start each service in a separate terminal window:

#### 1. Core API (`apps/core-api`) — Port `3001`
```bash
cd apps/core-api
npx nest start
```
- **GraphQL Endpoint**: `http://localhost:3001/graphql`
- **Health Check**: `http://localhost:3001/health`
- **Prometheus Metrics**: `http://localhost:3001/metrics`

#### 2. Webhook Ingestion Service (`apps/webhook-ingestion`) — Port `3002`
```bash
cd apps/webhook-ingestion
npx ts-node src/index.ts
```

#### 3. Execution Worker (`apps/execution-worker`)
```bash
cd apps/execution-worker
npx ts-node src/main.ts
```

#### 4. Scheduler Service (`apps/scheduler`)
```bash
cd apps/scheduler
npx ts-node src/index.ts
```

#### 5. Frontend Web App (`apps/frontend`) — Port `3003`
```bash
cd apps/frontend
npm run dev
```
- **Visual Canvas URL**: `http://localhost:3003/workflows/demo-workflow-001`

---

### Step 4: Verify the Setup

1. **Verify Health Endpoint**:
   ```bash
   curl http://localhost:3001/health
   # Expected Output: {"status":"OK"}
   ```

2. **Test End-to-End Event Processing**:
   Simulate an incoming webhook payload:
   ```bash
   curl -X POST http://localhost:3002/v1/webhooks/demo-workflow-001 \
     -H "Content-Type: application/json" \
     -d '{"event": "pull_request.merged", "repository": "my-app"}'
   ```
   **Response**: `{"message":"Webhook received","executionId":"..."}`
