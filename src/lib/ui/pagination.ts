export const DEFAULT_PAGE_SIZE = 25;

export interface PageRange {
  page: number;
  pageSize: number;
  from: number;
  to: number;
}

/**
 * Converts a 1-based page number into an inclusive Supabase `.range(from, to)` tuple.
 */
export function getPaginationRange(
  rawPage: string | number | undefined,
  pageSize = DEFAULT_PAGE_SIZE
): PageRange {
  const parsed = typeof rawPage === "number" ? rawPage : Number.parseInt(rawPage ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}
