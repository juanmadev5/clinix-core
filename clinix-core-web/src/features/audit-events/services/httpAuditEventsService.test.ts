import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { HttpAuditEventsService } from './httpAuditEventsService'

const AUDIT_EVENTS_URL = `${API_BASE_URL}/api/v1/audit-events`
const ACCESS_TOKEN = 'fake-access-token'
const ACTOR_ID = '11111111-1111-1111-1111-111111111111'
const TARGET_ID = '22222222-2222-2222-2222-222222222222'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('HttpAuditEventsService', () => {
  describe('given every filter is set', () => {
    it('then it sends each one under its wire name and maps the events, null actor fields included', async () => {
      // Given
      let capturedSearchParams: URLSearchParams | undefined
      server.use(
        http.get(AUDIT_EVENTS_URL, ({ request }) => {
          capturedSearchParams = new URL(request.url).searchParams
          return HttpResponse.json({
            items: [
              {
                id: 'event-1',
                action: 'user.created',
                actor_id: ACTOR_ID,
                actor_email: 'admin@clinixcore.test',
                actor_role: 'admin',
                target_id: TARGET_ID,
                target_type: 'user',
                occurred_at: '2026-12-01T10:00:00Z',
              },
              {
                id: 'event-2',
                action: 'auth.login_failed',
                actor_id: null,
                actor_email: null,
                actor_role: null,
                target_id: null,
                target_type: null,
                occurred_at: '2026-12-01T09:00:00Z',
              },
            ],
            page: 1,
            page_size: 25,
            total_count: 2,
            total_pages: 1,
          })
        }),
      )
      const service = new HttpAuditEventsService()

      // When
      const result = await service.listAuditEvents(
        { actionPrefix: 'user.', actorId: ACTOR_ID, from: '2026-12-01T00:00:00.000Z', to: '2026-12-02T00:00:00.000Z' },
        1,
        25,
        ACCESS_TOKEN,
      )

      // Then
      expect(Object.fromEntries(capturedSearchParams ?? [])).toEqual({
        page: '1',
        page_size: '25',
        action: 'user.',
        actor_id: ACTOR_ID,
        from: '2026-12-01T00:00:00.000Z',
        to: '2026-12-02T00:00:00.000Z',
      })
      expect(result.items).toEqual([
        {
          id: 'event-1',
          action: 'user.created',
          actorId: ACTOR_ID,
          actorEmail: 'admin@clinixcore.test',
          actorRole: 'Admin',
          targetId: TARGET_ID,
          targetType: 'user',
          occurredAt: '2026-12-01T10:00:00Z',
        },
        {
          id: 'event-2',
          action: 'auth.login_failed',
          actorId: null,
          actorEmail: null,
          actorRole: null,
          targetId: null,
          targetType: null,
          occurredAt: '2026-12-01T09:00:00Z',
        },
      ])
    })
  })

  describe('given no filter is set', () => {
    it('then it sends only the pagination parameters', async () => {
      // Given
      let capturedSearchParams: URLSearchParams | undefined
      server.use(
        http.get(AUDIT_EVENTS_URL, ({ request }) => {
          capturedSearchParams = new URL(request.url).searchParams
          return HttpResponse.json({ items: [], page: 1, page_size: 25, total_count: 0, total_pages: 0 })
        }),
      )
      const service = new HttpAuditEventsService()

      // When
      await service.listAuditEvents({}, 1, 25, ACCESS_TOKEN)

      // Then
      expect([...(capturedSearchParams?.keys() ?? [])]).toEqual(['page', 'page_size'])
    })
  })
})
