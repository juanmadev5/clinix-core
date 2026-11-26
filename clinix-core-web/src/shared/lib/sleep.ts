/** Resolves after the given duration - used by mock service implementations to simulate real
 * network latency so loading states actually show during local development. */
export function sleep(durationMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMs))
}
