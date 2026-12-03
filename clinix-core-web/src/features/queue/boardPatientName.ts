const NAME_SEPARATOR = /\s+/

/**
 * Shortens a patient's full name to what the public waiting-room board shows - first word plus the
 * initial of the last word ("María José García" -> "María G."). Enough for a patient to recognize
 * their own call next to the room number and the spoken announcement, without putting every
 * waiting patient's full name on a screen anyone in the room can read. Patients only carry a
 * single free-text `full_name`, so "first word / last word" is a heuristic, not a parsed
 * first/last name.
 */
export function formatBoardPatientName(fullName: string): string {
  const nameParts = fullName.trim().split(NAME_SEPARATOR).filter((namePart) => namePart.length > 0)
  if (nameParts.length <= 1) {
    return nameParts[0] ?? ''
  }
  const firstName = nameParts[0]
  const lastNameInitial = nameParts[nameParts.length - 1].charAt(0).toLocaleUpperCase()
  return `${firstName} ${lastNameInitial}.`
}
