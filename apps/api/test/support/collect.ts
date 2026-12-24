/** Reads every page of a list into one array. */
export async function collect<T>(pages: AsyncIterable<readonly T[]>): Promise<T[]> {
  const records: T[] = [];
  for await (const page of pages) {
    records.push(...page);
  }
  return records;
}
