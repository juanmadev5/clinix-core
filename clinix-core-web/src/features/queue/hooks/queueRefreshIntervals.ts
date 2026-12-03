/** How often a queue screen re-reads its state on its own: the médico's attention screen always
 * (another device may have changed it), the corridor board only while its real-time connection is
 * down. */
export const QUEUE_POLLING_INTERVAL_MS = 30_000
