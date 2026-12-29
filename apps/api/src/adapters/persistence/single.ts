/** The only row of a query that always returns one, such as an insert or an aggregate. */
export function single<T>(rows: T[]): T {
  const [row] = rows;
  if (row === undefined) throw new Error("Expected one row, got none.");
  return row;
}
