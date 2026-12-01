import type { Role } from '../auth/types/auth.types'

/**
 * Mirrors `AppointmentsController`'s/`MedicAvailableSlotsController`'s flat class-level role gate
 * (`RoleGroups.ReceptionMedicSpecial`) shared by every turnos endpoint (listing médicos by
 * specialty, available slots, booking, listing, cancelling, rescheduling). It does *not* capture
 * the finer, institution-mode-derived rule for who may actually book/cancel/reschedule: `reception`
 * only in the clinic case, `medic`/`special` only in the independent case (no `reception` account
 * can ever exist there) - the same institution-mode nuance `specialtyAccessRules.ts`'s
 * `canCreateSpecialty` doc comment already explains for specialty creation. That rule is enforced
 * server-side via `AppointmentAccessGuard` and can't be determined client-side, since a signed-in
 * `medic`/`special` session can't be told apart from "the lone independent médico" vs. "a médico in
 * a clinic that already has reception". So this role set drives the route guard and the booking/
 * cancel/reschedule UI is offered to all three roles equally, optimistically - a disallowed attempt
 * still rejects server-side with `APPOINTMENT_ACTION_NOT_ALLOWED`, surfaced as a normal form/action
 * error.
 */
export const APPOINTMENT_ACCESS_ROLES: readonly Role[] = ['Reception', 'Medic', 'Special']
