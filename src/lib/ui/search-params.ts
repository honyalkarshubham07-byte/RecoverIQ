export type SearchParamInput = Record<string, string | string[] | undefined>;

export function getSingleParam(
  params: SearchParamInput,
  key: string
): string | undefined {
  const val = params[key];
  if (Array.isArray(val)) {
    return val[0];
  }
  return val && val.trim().length > 0 ? val.trim() : undefined;
}

/**
 * Builds a relative URL preserving existing searchParams while updating/deleting keys.
 */
export function buildQueryHref(
  pathname: string,
  current: SearchParamInput,
  updates: Record<string, string | number | undefined | null>
): string {
  const sp = new URLSearchParams();

  for (const [k, v] of Object.entries(current)) {
    const single = Array.isArray(v) ? v[0] : v;
    if (single && single.trim().length > 0) {
      sp.set(k, single.trim());
    }
  }

  for (const [k, v] of Object.entries(updates)) {
    if (v === undefined || v === null || String(v).trim() === "") {
      sp.delete(k);
    } else {
      sp.set(k, String(v));
    }
  }

  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
