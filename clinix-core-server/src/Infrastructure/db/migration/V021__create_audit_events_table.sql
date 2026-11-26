-- Durable, queryable counterpart of the console-only AuditEvent log line - backs the sys_admin
-- observability panel's security/access and business-action-traceability views. actor_id/target_id
-- are deliberately not foreign keys: target_type is polymorphic (user, patient, specialty,
-- appointment, ...), and an audit trail must keep every past row readable even if the entity it
-- once pointed at is later removed.
CREATE TABLE audit_events
(
    id          uuid PRIMARY KEY,
    occurred_at timestamptz NOT NULL,
    action      varchar(100) NOT NULL,
    actor_id    uuid NULL,
    actor_role  varchar(20) NULL,
    target_id   uuid NULL,
    target_type varchar(50) NULL
);

CREATE INDEX audit_events_action_idx ON audit_events (action);
CREATE INDEX audit_events_actor_id_idx ON audit_events (actor_id);
CREATE INDEX audit_events_occurred_at_idx ON audit_events (occurred_at DESC);
