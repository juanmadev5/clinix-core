// Many concurrent WebSocket connections to the corridor-queue SignalR hub
// (ClinixCore.Api.Hubs.CorridorQueueHub), mirroring a waiting-room full of `display` screens all
// watching the same corridor in real time.
//
// SignalR is not raw WebSocket - it layers its own JSON Hub Protocol on top: after the WebSocket
// upgrade, the client sends a handshake request `{"protocol":"json","version":1}` terminated by
// the record separator 0x1E, and every message after that (including this one) is also
// 0x1E-terminated. A successful handshake response is an empty JSON object (`{}`), again
// 0x1E-terminated. Verified against this project's own running hub (see
// load-testing/README.md's "Why these two SignalR specifics" note) before writing this script,
// not assumed from memory.
//
// Auth: the hub's JWT bearer handler only accepts the token via an `access_token` query-string
// parameter (never a header) for this one route, since browsers can't set a header on the
// WebSocket transport - see ClinixCore.Api.Program.cs's JwtBearerEvents.OnMessageReceived.
import http from 'k6/http';
import ws from 'k6/ws';
import { Counter } from 'k6/metrics';
import { BASE_URL, SEED, API_ORIGIN, INSECURE_SKIP_TLS_VERIFY } from './lib/config.js';

const HUB_PATH = '/hubs/corridor-queue';
const RECORD_SEPARATOR = '\x1e';
const CONNECTION_HOLD_SECONDS = Number(__ENV.HOLD_SECONDS || 30);

const connectionsOpened = new Counter('queue_ws_connections_opened');
const handshakesSucceeded = new Counter('queue_ws_handshakes_succeeded');
const connectionsFailed = new Counter('queue_ws_connections_failed');
const messagesReceived = new Counter('queue_ws_messages_received');

export const options = {
  scenarios: {
    queue_connections: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 100),
      duration: __ENV.DURATION || '3m',
    },
  },
  insecureSkipTLSVerify: INSECURE_SKIP_TLS_VERIFY,
};

export function setup() {
  const loginRes = http.post(`${BASE_URL}/auth/login`, JSON.stringify(SEED.credentials.display), {
    headers: { 'Content-Type': 'application/json' },
  });
  if (loginRes.status !== 200) {
    throw new Error(`Display login failed: ${loginRes.status} ${loginRes.body}`);
  }

  return { token: loginRes.json('access_token') };
}

export default function (data) {
  const negotiateRes = http.post(
    `${API_ORIGIN}${HUB_PATH}/negotiate?negotiateVersion=1&access_token=${data.token}`,
    null,
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (negotiateRes.status !== 200) {
    connectionsFailed.add(1);
    console.error(`Negotiate failed: ${negotiateRes.status} ${negotiateRes.body}`);
    return;
  }

  const connectionToken = negotiateRes.json('connectionToken');
  const wsOrigin = API_ORIGIN.replace('https://', 'wss://');
  const wsUrl = `${wsOrigin}${HUB_PATH}?id=${connectionToken}&access_token=${data.token}`;

  const response = ws.connect(wsUrl, {}, function (socket) {
    socket.on('open', function () {
      connectionsOpened.add(1);
      socket.send(JSON.stringify({ protocol: 'json', version: 1 }) + RECORD_SEPARATOR);
    });

    let handshakeDone = false;
    socket.on('message', function (rawMessage) {
      if (!handshakeDone) {
        handshakeDone = true;
        handshakesSucceeded.add(1);
        socket.send(
          JSON.stringify({ type: 1, target: 'JoinCorridorGroup', arguments: [SEED.corridor_id] }) + RECORD_SEPARATOR
        );
        return;
      }
      messagesReceived.add(1);
    });

    socket.on('error', function (error) {
      connectionsFailed.add(1);
      console.error(`WebSocket error: ${JSON.stringify(error)}`);
    });

    socket.setTimeout(function () {
      socket.close();
    }, CONNECTION_HOLD_SECONDS * 1000);
  });

  if (!response || response.status !== 101) {
    connectionsFailed.add(1);
  }
}
