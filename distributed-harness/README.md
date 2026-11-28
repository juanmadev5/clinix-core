# Distributed/HTTPS test harness

A local testing rig for `clinix-core-server`, not a day-to-day dev environment (that's the root [`docker-compose.yml`](../docker-compose.yml) or a direct `dotnet run` — see [`clinix-core-server/README.md`](../clinix-core-server/README.md)). It exists specifically to test two things a single instance can't: that a rate limit stays the *same* limit across more than one instance of this API behind a load balancer, and that the app behaves correctly behind a TLS-terminating reverse proxy (correct client IP, correct scheme, no redirect loop).

**Topology**: `nginx` (TLS termination, round-robin load balancing) in front of two identical containers, `backend-1`/`backend-2`, both connecting to the repo root's own Postgres/Redis (`postgres`/`redis`, reached by service name over the external network declared below) — neither is started or owned by this compose file. All three of this harness's own containers additionally share a fixed-subnet (`172.28.0.0/16`) Docker network, which this compose file passes to each backend as `ForwardedHeaders__TrustedNetworks__0` — only a request whose immediate peer is nginx (inside that network) ever has its `X-Forwarded-For`/`X-Forwarded-Proto`/`X-Forwarded-Host` believed.

**The root `docker-compose.yml` must already be up** before this harness is — it reaches that compose's `postgres`/`redis` services through its own Docker network (`clinixcore_default`, the default network for the root compose's project name `clinixcore`), declared below as an external network:

```bash
# from the repo root, once
docker compose up -d postgres redis
```

**Bring this harness up**:

1. Install [mkcert](https://github.com/FiloSottile/mkcert) (MIT-licensed) if not already present, then generate a certificate for `localhost` once:

   ```bash
   mkcert -install
   mkdir -p nginx/certs
   mkcert -cert-file nginx/certs/localhost.pem -key-file nginx/certs/localhost-key.pem localhost 127.0.0.1 ::1
   ```

   `nginx/certs/` is gitignored — these files are machine-local, regenerate them on any fresh checkout. Only `nginx/nginx.conf` itself is tracked.

2. Copy `.env.example` to `.env` and fill in a real `JWT_SIGNING_KEY` (at least 32 bytes, e.g. `openssl rand -base64 48`). `.env` is gitignored; `docker compose` reads it automatically.

3. ```bash
   docker compose up -d --build
   ```

**Exposes**: `https://localhost:8443` — nginx terminates TLS there and round-robins plain HTTP to `backend-1`/`backend-2` over the internal `172.28.0.0/16` network. nginx deliberately does not expose which replica answered a given request (an earlier `X-Upstream-Addr` debug header was removed per a security review — it leaked internal container topology to any caller, authenticated or not); confirm round-robin behavior by inspecting `docker logs`/correlation IDs instead.

Since the certificate is issued by mkcert's own local CA (not a public one), a client that doesn't already trust that CA in its system store needs it passed explicitly, e.g. `curl --cacert "$(mkcert -CAROOT)/rootCA.pem" https://localhost:8443/health`.

Bring it down (this harness's own containers only — the root compose's Postgres/Redis and the separate observability stack are untouched either way):

```bash
docker compose down
```
