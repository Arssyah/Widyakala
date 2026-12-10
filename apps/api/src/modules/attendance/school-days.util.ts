/**
 * Calculate the excuse submission deadline using 3 school days (Monday-Friday),
 * inclusive of the first day of absence (D-028).
 *
 * Example:
 * - Monday    -> Wednesday (Mon=1, Tue=2, Wed=3)
 * - Thursday  -> Monday    (Thu=1, Fri=2, Mon=3)
 * - Friday    -> Tuesday   (Fri=1, Mon=2, Tue=3)
 * - Sat / Sun -> Wednesday (Mon=1, Tue=2, Wed=3)
 */
export function calculateExcuseDueDate(
  absenceDateIso: string,
  schoolDaysRequired = 3,
): string {
  const parts = absenceDateIso.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    throw new Error(`Invalid ISO date: ${absenceDateIso}`);
  }

  const cursor = new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!));
  let counted = 0;

  while (counted < schoolDaysRequired) {
    const dayOfWeek = cursor.getUTCDay(); // 0=Sun, 6=Sat
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      counted += 1;
      if (counted === schoolDaysRequired) {
        break;
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const yyyy = cursor.getUTCFullYear();
  const mm = String(cursor.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(cursor.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
