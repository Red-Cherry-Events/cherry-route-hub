/**
 * Reads every row of a query. The data service returns at most 1,000 rows per
 * request (a `.limit()` above that is silently cut), so lists, counts, exports
 * and send audiences must page or they quietly lose everything past the cap.
 *
 * `build` returns a fresh query each time, ending in an order on a unique
 * column so pages never overlap. A failed page throws rather than returning a
 * short list that looks complete.
 */
type Page<T> = { data: T[] | null; error: { message: string } | null };
type Pageable<T> = { range(from: number, to: number): PromiseLike<Page<T>> };

const ROW_PAGE = 1000;

export async function allRows<T>(build: () => Pageable<T>, maxRows = 200_000): Promise<T[]> {
  const out: T[] = [];
  while (out.length <= maxRows) {
    const { data, error } = await build().range(out.length, out.length + ROW_PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    // Advance by what actually arrived, so a lower cap than ROW_PAGE still reads everything.
    if (rows.length === 0) break;
    out.push(...rows);
  }
  // More rows than the caller allowed for: fail rather than hand back a list that looks complete.
  if (out.length > maxRows) throw new Error(`More than ${maxRows} rows to read`);
  return out;
}
