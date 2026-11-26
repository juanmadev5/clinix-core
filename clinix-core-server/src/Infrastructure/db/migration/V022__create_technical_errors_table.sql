-- Queryable record of every exception GlobalExceptionHandler ever catches - the technical-errors
-- half of the sys_admin observability panel, separate from audit_events since its shape (exception
-- type, message, request path/method, correlation id) is genuinely different data, not a business
-- action.
CREATE TABLE technical_errors
(
    id             uuid PRIMARY KEY,
    occurred_at    timestamptz NOT NULL,
    exception_type varchar(200) NOT NULL,
    message        text NOT NULL,
    request_path   varchar(500) NOT NULL,
    request_method varchar(10) NOT NULL,
    correlation_id varchar(100) NULL
);

CREATE INDEX technical_errors_occurred_at_idx ON technical_errors (occurred_at DESC);
CREATE INDEX technical_errors_exception_type_idx ON technical_errors (exception_type);
