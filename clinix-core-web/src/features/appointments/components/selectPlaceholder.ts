/** The text of a cascading select's first, empty option: a loading message while its options are
 * still being fetched, its normal placeholder ("Select a médico", "All médicos") otherwise. */
export function getSelectPlaceholderLabel(isLoading: boolean, loadingLabel: string, idleLabel: string): string {
  if (isLoading) {
    return loadingLabel
  }
  return idleLabel
}
