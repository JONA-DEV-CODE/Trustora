# Trustora Observability Stack Setup Guide

## Overview

This guide provides comprehensive instructions for operators to set up logging, metrics, and distributed tracing for Trustora. The observability stack consists of:

- **Prometheus** — Metrics collection and time-series database
- **Grafana** — Metrics visualization and dashboards
- **Loki** — Log aggregation and querying
- **Promtail** — Log forwarder to Loki
- **Jaeger** — Distributed tracing (optional, for advanced tracing)
- **AlertManager** — Alert routing and notification

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Detailed Configuration](#detailed-configuration)
4. [Key Metrics](#key-metrics)
5. [Logging](#logging)
6. [Alerting](#alerting)
7. [Distributed Tracing](#distributed-tracing)
8. [Dashboard Setup](#dashboard-setup)
9. [Troubleshooting](#troubleshooting)
10. [Production Deployment](#production-deployment)

---

## Prerequisites

- Docker and Docker Compose (v1.29+)
- Kubernetes 1.20+ (for Kubernetes deployments)
- 4+ GB RAM available
- 20 GB disk space (for metrics and logs storage)
- Network access to Stellar RPC endpoint

---

## Quick Start

### 1. Start the Observability Stack

```bash
cd monitoring
docker-compose up -d
```

This starts the complete observability stack:

```
Container    Port  Purpose
────────────────────────────────────────────────────────────
api-server   3001  Trustora REST API (writes logs to shared volume)
prometheus   9090  Metrics DB & scraper
grafana      3000  Visualization (admin/admin)
loki         3100  Log aggregation
promtail     —     Log shipper (tails /var/log/trustora/*.log)
alertmanager 9093  Alert routing
exporter     9101  Trustora metrics
```

### 2. Access Services

- **Grafana:** http://localhost:3000 (default: admin/admin)
- **Prometheus:** http://localhost:9090
- **AlertManager:** http://localhost:9093
- **Loki:** http://localhost:3100
- **api-server:** http://localhost:3001

### 3. Verify Metrics Collection

```bash
curl http://localhost:9101/metrics
```

You should see metrics like:
```
# HELP trustora_credentials_total Total credentials issued
trustora_credentials_total 125
```

---

## Detailed Configuration

### Prometheus Configuration

**File:** `monitoring/prometheus/prometheus.yml`

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    monitor: 'trustora'

scrape_configs:
  - job_name: 'trustora'
    static_configs:
      - targets: ['exporter:9101']
    scrape_interval: 15s

  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']

rule_files:
  - /etc/prometheus/alerts.yml
```

**Key Configuration Parameters:**

| Parameter | Default | Description |
|-----------|---------|-------------|
| `scrape_interval` | 15s | How often to collect metrics |
| `evaluation_interval` | 15s | How often to evaluate alert rules |
| `retention.time` | 30d | How long to retain metrics data |

**To modify scrape interval (for high-frequency monitoring):**

```yaml
global:
  scrape_interval: 5s  # More frequent collection
```

### Loki Configuration

**File:** `monitoring/loki/loki.yml`

```yaml
auth_enabled: false

ingester:
  chunk_idle_period: 3m
  max_chunk_age: 1h
  max_streams_per_user: 10000

storage_config:
  filesystem:
    directory: /loki/chunks

limits_config:
  ingestion_rate_mb: 16
  ingestion_burst_size_mb: 20
```

### Promtail Configuration

**File:** `monitoring/loki/promtail.yml`

Promtail forwards application logs to Loki:

```yaml
clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: system
    static_configs:
      - targets:
          - localhost
        labels:
          job: syslog
          __path__: /var/log/**/*.log
```

**To add custom application logs:**

```yaml
scrape_configs:
  - job_name: trustora-app
    static_configs:
      - targets:
          - localhost
        labels:
          job: app
          __path__: /var/log/trustora/*.log
```

---

## Key Metrics

### Credential Metrics

| Metric | Type | Description |
|--------|------|-------------|
| `trustora_credentials_total` | Counter | Total credentials issued |
| `trustora_credentials_revoked` | Counter | Total credentials revoked |
| `trustora_credentials_verified` | Counter | Total credential verifications |
| `trustora_credential_issuance_duration_seconds` | Histogram | Time to issue credential |

### Quorum Metrics

| Metric | Type | Description |
|--------|------|-------------|
| `trustora_quorum_slices_total` | Gauge | Active quorum slices |
| `trustora_attestations_received` | Counter | Total attestations |
| `trustora_consensus_lag_seconds` | Gauge | Lag in consensus |

### Smart Contract Metrics

| Metric | Type | Description |
|--------|------|-------------|
| `trustora_contract_calls_total` | Counter | Total contract invocations |
| `trustora_contract_storage_bytes` | Gauge | Contract storage usage |
| `trustora_contract_execution_duration_ms` | Histogram | Contract execution time |

### System Metrics

| Metric | Type | Description |
|--------|------|-------------|
| `trustora_api_requests_total` | Counter | API request count by endpoint |
| `trustora_api_duration_seconds` | Histogram | API response time |
| `trustora_api_errors_total` | Counter | API errors by type |

---

## Logging

### ✅ Log Aggregation — Live

> **Status: fully wired end-to-end as of #586.**
>
> api-server writes structured JSON logs to `/var/log/trustora/api.log` using
> [pino](https://github.com/pinojs/pino). promtail tails that file and ships
> every line to Loki. The "Contract Logs" panel in the `contract-health.json`
> Grafana dashboard queries `{job="trustora-api"}` and will show live log
> lines immediately after `docker compose up`.

### Log Driver and Path

| Component | Role | Path / mechanism |
|-----------|------|-----------------|
| api-server | Writer | pino → `/var/log/trustora/api.log` |
| promtail | Shipper | Tails `trustora-logs` named volume at `/var/log/trustora/*.log` |
| Loki | Store | Receives push from promtail, retains 30 days |
| Grafana | Viewer | Queries Loki datasource (uid `loki`) with `{job="trustora-api"}` |

The log path is shared via a Docker named volume (`trustora-logs`) so no
host path configuration is required. Both api-server and promtail mount the
same volume.

### Log Levels

Configure logging verbosity via environment variables:

```bash
# Application environment
export LOG_LEVEL=info      # debug, info, warn, error (default: info)
export LOG_STDOUT=true     # also write to stdout (default: true)
export LOG_FILE=/var/log/trustora/api.log  # log file path
```

Module-specific overrides:

```bash
# Format: MODULE_LOGS=<module>:<level>[,<module>:<level>...]
export MODULE_LOGS=auth:debug,webhook:warn
```

### Log Format

Every log line is NDJSON. Required fields that Loki's JSON parser uses for
label extraction:

```json
{
  "level": "info",
  "time": "2026-08-21T19:00:00.000Z",
  "service": "trustora-api",
  "module": "http",
  "msg": "Request completed",
  "method": "GET",
  "path": "/health",
  "status": 200,
  "duration": 3
}
```

### Log Shipping

Logs are automatically shipped to Loki by promtail. To access logs:

**Via Grafana:**
1. Open Grafana → Explore
2. Select the `Loki` datasource
3. Enter a query:

```logql
{job="trustora-api"}
```

**Common log queries:**

```logql
# All error-level log lines
{job="trustora-api"} | json | level="error"

# HTTP requests to a specific path
{job="trustora-api"} | json | path="/api/credentials"

# Slow responses (> 500 ms)
{job="trustora-api"} | json | duration > 500

# All auth module events
{job="trustora-api"} | json | module="auth"
```

### Application Logging Integration

The api-server uses the `logger` singleton from `src/services/logger.ts`:

```typescript
import { logger } from './services/logger.js';

// Basic usage
logger.info('Credential issued', 'credentials', { credentialId: 'cred-42' });
logger.error('Contract call failed', 'soroban', { error: err.message });

// Module-specific level filtering
logger.debug('Detailed auth trace', 'auth', { sessionId });
```

The HTTP middleware (`src/middleware/structuredLogging.ts`) automatically logs
every incoming request and its completion with `method`, `path`, `status`, and
`duration` fields.

---

## Alerting

### Alert Rules

**File:** `monitoring/prometheus/alerts.yml`

Common alert rules:

```yaml
groups:
  - name: trustora
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: rate(trustora_api_errors_total[5m]) > 0.05
        for: 5m
        annotations:
          summary: "High error rate ({{ $value | humanizePercentage }})"

      - alert: SlowContractExecution
        expr: histogram_quantile(0.99, trustora_contract_execution_duration_ms) > 5000
        for: 10m
        annotations:
          summary: "Slow contract execution (p99: {{ $value }}ms)"

      - alert: StorageAlmostFull
        expr: trustora_contract_storage_bytes / trustora_contract_storage_limit > 0.8
        for: 5m
        annotations:
          summary: "Contract storage {{ $value | humanizePercentage }} full"
```

### Configuring Notifications

**AlertManager Configuration:** `monitoring/prometheus/alertmanager.yml`

```yaml
global:
  resolve_timeout: 5m

route:
  group_by: ['alertname', 'cluster']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 24h
  receiver: 'default'

receivers:
  - name: 'default'
    webhook_configs:
      - url: 'http://alertmanager-webhook:5001/'

  - name: 'slack'
    slack_configs:
      - api_url: 'YOUR_SLACK_WEBHOOK_URL'
        channel: '#alerts'
        title: 'Trustora Alert'
```

**To send alerts to Slack:**

1. Create a Slack webhook: https://api.slack.com/messaging/webhooks
2. Update `alertmanager.yml`:

```yaml
receivers:
  - name: 'slack'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
        channel: '#trustora-alerts'
```

3. Restart AlertManager:

```bash
docker-compose restart alertmanager
```

---

## Distributed Tracing

### Optional: Enable Jaeger Tracing

For advanced performance analysis, integrate Jaeger:

1. **Add Jaeger to docker-compose:**

```yaml
jaeger:
  image: jaegertracing/all-in-one:latest
  ports:
    - "16686:16686"
    - "14250:14250"
  environment:
    COLLECTOR_ZIPKIN_HOST_PORT: ":9411"
```

2. **Instrument application:**

```rust
use opentelemetry_jaeger::new_pipeline;
use tracing_opentelemetry::OpenTelemetryLayer;

let tracer = new_pipeline()
    .install_simple()
    .expect("Failed to initialize tracer");

// Now use spans in your code
let span = tracing::span!(tracing::Level::INFO, "issue_credential");
```

3. **Access traces:** http://localhost:16686

---

## Dashboard Setup

### Pre-configured Dashboards

Grafana comes with pre-built dashboards in `monitoring/grafana/dashboards/`:

**To add a custom dashboard:**

1. Open Grafana → Dashboards → Create Dashboard
2. Add panels with queries:

```
# Credentials issued per hour
rate(trustora_credentials_total[1h])

# API response time p95
histogram_quantile(0.95, trustora_api_duration_seconds)

# Quorum consensus lag
trustora_consensus_lag_seconds
```

3. Save the dashboard as JSON in `monitoring/grafana/dashboards/`

### Example Panel: Credential Issuance Rate

```json
{
  "title": "Credentials Issued (per minute)",
  "targets": [
    {
      "expr": "rate(trustora_credentials_total[1m])",
      "refId": "A"
    }
  ],
  "type": "graph"
}
```

---

## Troubleshooting

### Issue: No metrics appearing in Prometheus

**Solution:**
1. Verify exporter is running: `docker ps | grep exporter`
2. Check exporter logs: `docker logs monitoring_trustora-exporter_1`
3. Verify connectivity: `curl http://exporter:9101/metrics`

### Issue: Logs not appearing in Loki

**Solution:**
1. Confirm api-server is running and writing to the log file:
   ```bash
   docker compose exec api-server ls -la /var/log/trustora/
   docker compose exec api-server tail -5 /var/log/trustora/api.log
   ```
2. Check that the `trustora-logs` named volume is mounted by both services:
   ```bash
   docker compose config | grep -A5 trustora-logs
   ```
3. Check Promtail logs: `docker compose logs promtail`
4. Verify promtail can read the file: the volume must be mounted at `/var/log/trustora` in the promtail container.
5. Check Loki is ready: `curl -s http://localhost:3100/ready`
6. Query Loki directly to rule out a Grafana configuration issue:
   ```bash
   curl -G http://localhost:3100/loki/api/v1/query \
     --data-urlencode 'query={job="trustora-api"}' | jq .
   ```

### Issue: High memory usage

**Solution:**
1. Reduce retention time in Prometheus:
   ```bash
   --storage.tsdb.retention.time=7d  # Default 30d
   ```

2. Limit Loki ingestion:
   ```yaml
   limits_config:
     ingestion_rate_mb: 8  # Reduce from 16
   ```

### Issue: Slow Grafana dashboards

**Solution:**
1. Reduce graph time window (e.g., last 1 hour instead of last 7 days)
2. Increase Prometheus evaluation interval to 30s
3. Add rate limiting to queries

---

## Production Deployment

### Kubernetes Deployment

For production Kubernetes environments, use Helm charts:

```bash
# Install Prometheus stack
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install prometheus prometheus-community/kube-prometheus-stack -n monitoring --create-namespace

# Install Loki stack
helm repo add grafana https://grafana.github.io/helm-charts
helm install loki grafana/loki-stack -n monitoring
```

### Environment Variables

```bash
# monitoring/.env.production
STELLAR_RPC_URL=https://soroban-mainnet.stellar.org
CONTRACT_TRUSTORA=CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4
SCRAPE_INTERVAL_SECONDS=30
PROMETHEUS_RETENTION_DAYS=90
LOKI_RETENTION_DAYS=30
LOG_LEVEL=warn
```

### Data Backup

```bash
# Backup Prometheus data
docker exec monitoring_prometheus_1 tar czf /prometheus-backup.tar.gz /prometheus/

# Backup Grafana dashboards
docker exec monitoring_grafana_1 grafana-cli admin export-dashboard

# Backup Loki logs
docker exec monitoring_loki_1 tar czf /loki-backup.tar.gz /loki/
```

### High Availability

For HA Prometheus:

```yaml
# Use Thanos for long-term storage
global:
  external_labels:
    cluster: 'us-east-1'

storage_config:
  s3:
    bucket: 'trustora-metrics'
    endpoint: 's3.amazonaws.com'
```

---

## Maintenance

### Regular Tasks

| Task | Frequency | Command |
|------|-----------|---------|
| Update container images | Monthly | `docker-compose pull && docker-compose up -d` |
| Prune old data | Quarterly | `docker system prune --volumes` |
| Rotate logs | Weekly | `logrotate /etc/logrotate.d/trustora` |
| Review alert rules | Monthly | Review `alerts.yml` |

### Health Checks

```bash
# Check all services are running
docker-compose ps

# Test Prometheus
curl -s http://localhost:9090/-/healthy

# Test Grafana
curl -s http://localhost:3000/api/health

# Test Loki
curl -s http://localhost:3100/ready
```

---

## Support & Resources

- **Prometheus Docs:** https://prometheus.io/docs/
- **Grafana Docs:** https://grafana.com/docs/
- **Loki Docs:** https://grafana.com/docs/loki/
- **Trustora GitHub:** https://github.com/QuorumProof/QuorumProof
- **Issues & Support:** https://github.com/QuorumProof/QuorumProof/issues
