# Observability stack (Grafana, Prometheus, Loki)

Infrastructure `clinix-core-server` depends on but doesn't own — unlike its own Postgres/Redis (see the root `docker-compose.yml`), this is third-party infra, kept in its own compose file, separate from the backend's. Scrapes/receives telemetry from `clinix-core-server`; it doesn't run the backend itself.

## Bring it up

```bash
cd observability
docker compose up -d
```

Bring it down:

```bash
docker compose down
```

## Services and ports

| Service | Port | Notes |
| --- | --- | --- |
| Grafana | `3000` | Default credentials `admin` / `admin` (changed on first login prompt). Prometheus and Loki are already provisioned as datasources — no manual click-through needed. |
| Prometheus | `9090` | Scrapes `clinix-core-server`'s `GET /metrics` at `host.docker.internal:5002` (see `prometheus/prometheus.yml`) — the backend is expected to be running directly on the host, not inside this compose network. |
| Loki | `3100` | Receives logs pushed by `clinix-core-server`'s Serilog `Serilog.Sinks.Grafana.Loki` sink (configured via the backend's own `Observability:LokiUrl`, see `clinix-core-server/README.md`). |

## Layout

- `prometheus/prometheus.yml` — scrape config.
- `loki/loki-config.yaml` — single-process local config (filesystem storage, no auth — local dev only).
- `grafana/provisioning/datasources/` — auto-provisioned Prometheus/Loki datasources.

No dashboard is provisioned yet — a separate follow-up task.
