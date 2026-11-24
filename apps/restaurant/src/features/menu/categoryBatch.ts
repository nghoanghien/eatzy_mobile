import type {
  CategoryDto,
  CategoryWrite,
} from "../../services/restaurant-api/menu";
export type CategoryDraft = CategoryWrite & { key: string; id?: number };
export type BatchResult = {
  draft: CategoryDraft;
  saved?: CategoryDto;
  error?: unknown;
};
export async function saveCategoryBatch(
  drafts: CategoryDraft[],
  api: {
    create: (draft: CategoryWrite) => Promise<CategoryDto>;
    update: (id: number, draft: CategoryWrite) => Promise<CategoryDto>;
  },
  guard: () => void,
): Promise<BatchResult[]> {
  const results: BatchResult[] = [];
  // Each row is a separate server transaction; wait for every attempted row.
  for (const draft of drafts) {
    try {
      guard();
      const fields = {
        name: draft.name,
        ...(draft.displayOrder !== undefined
          ? { displayOrder: draft.displayOrder }
          : {}),
      };
      const saved = await (draft.id === undefined
        ? api.create(fields)
        : api.update(draft.id, fields));
      results.push({ draft, saved });
    } catch (error) {
      results.push({ draft, error });
    }
  }
  return results;
}
