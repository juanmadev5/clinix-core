/** Rows per page for the corridor screens' own paginated lists. */
export const CORRIDOR_LIST_PAGE_SIZE = 20

/** clinix-core-server clamps `page_size` to 100 - the largest page the "load everything" catalogs
 * (`useAllPages`) can ask for, so they need as few round trips as possible. */
export const MAXIMUM_PAGE_SIZE = 100
