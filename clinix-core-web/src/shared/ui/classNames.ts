type ClassNamePart = string | false | null | undefined

/** Joins the truthy class-name fragments with single spaces, so a conditional fragment can be
 * written as `isSelected && 'bg-primary-subtle'` instead of a ternary yielding an empty string. */
export function joinClassNames(...parts: ClassNamePart[]): string {
  return parts.filter(Boolean).join(' ')
}
