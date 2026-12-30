/** The most that the server gives at once. */
const SIZE = 100;
const AT_ONCE = 4;

interface PageOf<T> {
  result: T[];
  meta: { pages: number };
}
export type LoadOrders<T> = (params: {
  page: number;
  size: number;
  sort: string;
  filter: string;
}) => Promise<PageOf<T> | undefined>;

/** When a day begins and ends in Vietnam. */
const beginOf = (day: string) => new Date(`${day}T00:00:00.000+07:00`).toISOString();
const endOf = (day: string) => new Date(`${day}T23:59:59.999+07:00`).toISOString();

/** Every delivered order that was placed on one of these days (`YYYY-MM-DD`, in Vietnam), however many there are. */
export async function deliveredBetween<T extends { id: number }>(
  load: LoadOrders<T>,
  { from, to }: { from: string; to: string },
): Promise<T[]> {
  const filter = `orderStatus:'DELIVERED' and createdAt>:'${beginOf(from)}' and createdAt<:'${endOf(to)}'`;
  const read = async (page: number) => {
    const answer = await load({ page, size: SIZE, sort: "createdAt,desc", filter });
    // Without a part of them the sum would be wrong
    if (!answer) throw new Error("The orders could not be loaded.");
    return answer;
  };
  const { result, meta } = await read(1);
  const orders = new Map(result.map((order) => [order.id, order]));
  for (let page = 2; page <= meta.pages; page += AT_ONCE) {
    const pages = Array.from({ length: Math.min(AT_ONCE, meta.pages - page + 1) }, (_, i) => read(page + i));
    // One that moved to the next page meanwhile comes twice
    for (const { result } of await Promise.all(pages)) for (const order of result) orders.set(order.id, order);
  }
  return [...orders.values()];
}
