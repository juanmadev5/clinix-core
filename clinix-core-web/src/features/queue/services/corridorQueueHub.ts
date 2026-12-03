import { HubConnectionBuilder } from '@microsoft/signalr'
import type { HubConnection, RetryContext } from '@microsoft/signalr'
import { API_BASE_URL } from '../../../shared/api/apiConfig'

/** clinix-core-server's `CorridorQueueHub.Route` - served from the same origin as the REST API. */
const CORRIDOR_QUEUE_HUB_PATH = '/hubs/corridor-queue'

/** The hub method a client calls to start receiving one corridor's pushes. Group membership is
 * per connection, so it must be called again after every reconnect (a reconnect is a new
 * connection server-side). */
export const JOIN_CORRIDOR_GROUP_METHOD = 'JoinCorridorGroup'

/** The client method the hub invokes with a `QueueUpdateDto` payload. */
export const RECEIVE_QUEUE_UPDATE_METHOD = 'ReceiveQueueUpdate'

/** Quick first retries for a blip, then a steady retry every 30 s for as long as it takes - a
 * waiting-room screen runs unattended, so it must never stop trying to reconnect on its own. */
const RECONNECT_DELAYS_MS = [0, 2_000, 5_000, 10_000] as const
const STEADY_RECONNECT_DELAY_MS = 30_000

function nextReconnectDelay(retryContext: RetryContext): number {
  return RECONNECT_DELAYS_MS[retryContext.previousRetryCount] ?? STEADY_RECONNECT_DELAY_MS
}

/**
 * Builds (but doesn't start) a connection to the corridor-queue hub. `getAccessToken` is called on
 * every (re)connect, so a token the auth feature refreshed in the meantime is picked up - browsers
 * can't set an `Authorization` header on a WebSocket, so the SignalR client sends it as the
 * `access_token` query parameter the hub accepts.
 */
export function createCorridorQueueConnection(getAccessToken: () => string): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}${CORRIDOR_QUEUE_HUB_PATH}`, { accessTokenFactory: getAccessToken })
    .withAutomaticReconnect({ nextRetryDelayInMilliseconds: nextReconnectDelay })
    .build()
}
