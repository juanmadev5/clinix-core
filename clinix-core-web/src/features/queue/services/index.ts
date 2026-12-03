import { HttpQueueService } from './httpQueueService'
import type { QueueService } from './queueService'

export const queueService: QueueService = new HttpQueueService()

export type { QueueService } from './queueService'
