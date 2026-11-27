-- Technical-error persistence is superseded by the Grafana/Prometheus/Loki observability stack:
-- unhandled exceptions are now a Serilog log event (reaching Loki and a local rolling file), not a
-- queryable Postgres row. See GlobalExceptionHandler.
DROP TABLE technical_errors;
