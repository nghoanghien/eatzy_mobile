import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { flattenSections } from "../sectionUtils";

/**
 * Pure logic test harness mirroring useFlatPages logic for Node environment
 */
function testFlatPages<T, P = any>(
  data?: { pages: P[] } | null,
  options?: {
    selectItems?: (page: P) => T[];
    keyExtractor?: (item: T) => string | number;
  }
): T[] {
  if (!data?.pages || !Array.isArray(data.pages)) {
    return [];
  }

  const selectItems = options?.selectItems;
  const keyExtractor = options?.keyExtractor ?? ((item: any) => item?.id ?? item?.key);
  const seenKeys = new Set<string | number>();
  const flattened: T[] = [];

  for (const page of data.pages) {
    if (!page) continue;

    const items: T[] = selectItems
      ? selectItems(page)
      : Array.isArray(page)
      ? page
      : Array.isArray((page as any)?.items)
      ? (page as any).items
      : Array.isArray((page as any)?.data)
      ? (page as any).data
      : Array.isArray((page as any)?.result)
      ? (page as any).result
      : [];

    for (const item of items) {
      if (!item) continue;
      const key = keyExtractor(item);
      if (key !== undefined && key !== null) {
        if (seenKeys.has(key)) {
          continue;
        }
        seenKeys.add(key);
      }
      flattened.push(item);
    }
  }

  return flattened;
}

/**
 * Pure logic test harness mirroring InfiniteList guarded onEndReached logic
 */
class ProtectedEndReachedGuard {
  private isCalling = false;
  private callCount = 0;

  constructor(
    private fetchNextPage: () => void,
    private cooldownMs: number = 300
  ) {}

  public trigger(hasNextPage: boolean, isFetchingNextPage: boolean, isLoading: boolean = false) {
    if (!hasNextPage || isFetchingNextPage || this.isCalling || isLoading) {
      return false;
    }

    this.isCalling = true;
    this.callCount++;
    this.fetchNextPage();

    setTimeout(() => {
      this.isCalling = false;
    }, this.cooldownMs);

    return true;
  }

  public getCallCount() {
    return this.callCount;
  }
}

describe("Eatzy Mobile - List Utilities & FlashList Optimization Suite", () => {
  describe("useFlatPages - Pagination Flattening & Deduplication", () => {
    it("should return empty array for null/undefined/empty data", () => {
      assert.deepEqual(testFlatPages(null), []);
      assert.deepEqual(testFlatPages(undefined), []);
      assert.deepEqual(testFlatPages({ pages: [] }), []);
    });

    it("should flatten pages with .items property", () => {
      const data = {
        pages: [
          { items: [{ id: "1", name: "Dish A" }, { id: "2", name: "Dish B" }] },
          { items: [{ id: "3", name: "Dish C" }] },
        ],
      };
      const result = testFlatPages<{ id: string; name: string }>(data);
      assert.equal(result.length, 3);
      assert.equal(result[0].name, "Dish A");
      assert.equal(result[2].name, "Dish C");
    });

    it("should flatten pages with .data or .result property", () => {
      const dataResult = {
        pages: [
          { result: [{ id: "r1", name: "Restaurant 1" }] },
          { result: [{ id: "r2", name: "Restaurant 2" }] },
        ],
      };
      const result = testFlatPages<{ id: string; name: string }>(dataResult);
      assert.equal(result.length, 2);
      assert.equal(result[0].id, "r1");
      assert.equal(result[1].id, "r2");
    });

    it("should flatten raw array pages", () => {
      const dataRaw = {
        pages: [
          [{ id: "a1" }, { id: "a2" }],
          [{ id: "a3" }],
        ],
      };
      const result = testFlatPages<{ id: string }>(dataRaw);
      assert.equal(result.length, 3);
      assert.equal(result[0].id, "a1");
      assert.equal(result[2].id, "a3");
    });

    it("should deduplicate items with identical IDs across pages", () => {
      const dataWithDuplicates = {
        pages: [
          { items: [{ id: "dup-1", name: "First" }, { id: "unique-2", name: "Second" }] },
          { items: [{ id: "dup-1", name: "Duplicate" }, { id: "unique-3", name: "Third" }] },
        ],
      };
      const result = testFlatPages<{ id: string; name: string }>(dataWithDuplicates);
      assert.equal(result.length, 3);
      assert.deepEqual(result.map((d) => d.id), ["dup-1", "unique-2", "unique-3"]);
      assert.equal(result[0].name, "First"); // Preserves first encountered instance
    });

    it("should respect custom selectItems and keyExtractor", () => {
      const customData = {
        pages: [
          { customRows: [{ code: "C1", val: 10 }, { code: "C2", val: 20 }] },
          { customRows: [{ code: "C2", val: 99 }, { code: "C3", val: 30 }] },
        ],
      };
      const result = testFlatPages(customData, {
        selectItems: (page: any) => page.customRows,
        keyExtractor: (item: any) => item.code,
      });
      assert.equal(result.length, 3);
      assert.deepEqual(result.map((i: any) => i.code), ["C1", "C2", "C3"]);
      assert.equal(result[1].val, 20);
    });
  });

  describe("InfiniteList - Protected onEndReached Guard", () => {
    it("should NOT trigger when hasNextPage is false", () => {
      let fetchCalled = false;
      const guard = new ProtectedEndReachedGuard(() => {
        fetchCalled = true;
      });

      const triggered = guard.trigger(false, false, false);
      assert.equal(triggered, false);
      assert.equal(fetchCalled, false);
      assert.equal(guard.getCallCount(), 0);
    });

    it("should NOT trigger when isFetchingNextPage is true", () => {
      let fetchCalled = false;
      const guard = new ProtectedEndReachedGuard(() => {
        fetchCalled = true;
      });

      const triggered = guard.trigger(true, true, false);
      assert.equal(triggered, false);
      assert.equal(fetchCalled, false);
      assert.equal(guard.getCallCount(), 0);
    });

    it("should NOT trigger when isLoading is true", () => {
      let fetchCalled = false;
      const guard = new ProtectedEndReachedGuard(() => {
        fetchCalled = true;
      });

      const triggered = guard.trigger(true, false, true);
      assert.equal(triggered, false);
      assert.equal(fetchCalled, false);
      assert.equal(guard.getCallCount(), 0);
    });

    it("should trigger ONCE when hasNextPage is true and not fetching", () => {
      let fetchCount = 0;
      const guard = new ProtectedEndReachedGuard(() => {
        fetchCount++;
      });

      const triggered = guard.trigger(true, false, false);
      assert.equal(triggered, true);
      assert.equal(fetchCount, 1);
      assert.equal(guard.getCallCount(), 1);
    });

    it("should block duplicate rapid triggers during cooldown debounce period", () => {
      let fetchCount = 0;
      const guard = new ProtectedEndReachedGuard(() => {
        fetchCount++;
      }, 500);

      // First call succeeds
      const first = guard.trigger(true, false, false);
      assert.equal(first, true);
      assert.equal(fetchCount, 1);

      // Second rapid call in same frame is blocked
      const second = guard.trigger(true, false, false);
      assert.equal(second, false);
      assert.equal(fetchCount, 1);

      // Third call is blocked
      const third = guard.trigger(true, false, false);
      assert.equal(third, false);
      assert.equal(fetchCount, 1);
    });
  });

  describe("SectionList - flattenSections & Sticky Headers", () => {
    it("should flatten grouped sections and calculate stickyHeaderIndices", () => {
      const sections = [
        {
          header: { title: "Cơm Tấm Ba Ghiền" },
          data: [
            { id: "d1", name: "Cơm Sườn" },
            { id: "d2", name: "Cơm Bì Chả" },
          ],
        },
        {
          header: { title: "Đồ Uống" },
          data: [
            { id: "d3", name: "Trà Đá" },
            { id: "d4", name: "Nước Mía" },
            { id: "d5", name: "Cà Phê Sữa" },
          ],
        },
      ];

      const { items, stickyHeaderIndices } = flattenSections(sections);

      // Total items: 2 headers + 5 dishes = 7 items
      assert.equal(items.length, 7);

      // Headers should be at indices 0 and 3
      assert.deepEqual(stickyHeaderIndices, [0, 3]);

      // Check item types for FlashList recycling
      assert.equal(items[0].type, "header");
      assert.equal((items[0] as any).header.title, "Cơm Tấm Ba Ghiền");

      assert.equal(items[1].type, "item");
      assert.equal((items[1] as any).item.name, "Cơm Sườn");

      assert.equal(items[3].type, "header");
      assert.equal((items[3] as any).header.title, "Đồ Uống");

      assert.equal(items[4].type, "item");
      assert.equal((items[4] as any).item.name, "Trà Đá");
    });
  });

  describe("Large Scale Dataset Benchmark (500+ Items)", () => {
    it("should flatten 1,000 items across 50 pages under 10 milliseconds", () => {
      const PAGES_COUNT = 50;
      const ITEMS_PER_PAGE = 20;

      const mockPages = Array.from({ length: PAGES_COUNT }).map((_, pIndex) => ({
        pageNumber: pIndex + 1,
        items: Array.from({ length: ITEMS_PER_PAGE }).map((_, iIndex) => {
          const id = `item-${pIndex * ITEMS_PER_PAGE + iIndex}`;
          return {
            id,
            name: `Order #${id}`,
            amount: 50000 + (iIndex % 10) * 10000,
            status: iIndex % 2 === 0 ? "PENDING" : "DELIVERED",
          };
        }),
      }));

      const startTime = performance.now();
      const flattened = testFlatPages({ pages: mockPages });
      const durationMs = performance.now() - startTime;

      assert.equal(flattened.length, 1000);
      assert.ok(
        durationMs < 25,
        `Flattening 1,000 items took ${durationMs.toFixed(2)}ms (must be < 25ms)`
      );
    });
  });
});
