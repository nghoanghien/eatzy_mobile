import type { GroupDraft, OptionDraft } from "./dishDraft";

/** The customer app shows the group with this name first, and counts it into the price of the dish. */
const MAIN = /^variant\b[\s:-]*/i;

let nextKey = 0;
export const newOption = (): OptionDraft => ({
  key: `new-${++nextKey}`,
  id: null,
  name: "",
  price: "0",
  available: true,
});
export const newGroup = (): GroupDraft => ({
  key: `new-${++nextKey}`,
  id: null,
  name: "",
  min: "0",
  max: "1",
  options: [newOption()],
});

export const isMainGroup = ({ name }: GroupDraft) => MAIN.test(name);

/** Only one group can be the main one. */
export const withMain = (groups: GroupDraft[], key: string) =>
  groups.map((group) => {
    const plain = group.name.replace(MAIN, "");
    if (group.key !== key) return MAIN.test(group.name) ? { ...group, name: plain } : group;
    if (MAIN.test(group.name)) return { ...group, name: plain };
    return { ...group, name: plain ? `Variant: ${plain}` : "Variant", min: "1", max: "1" };
  });

export const withGroup = (groups: GroupDraft[], key: string, next: Partial<GroupDraft>) =>
  groups.map((group) => (group.key === key ? { ...group, ...next } : group));

export const withOption = (options: OptionDraft[], key: string, next: Partial<OptionDraft>) =>
  options.map((option) => (option.key === key ? { ...option, ...next } : option));

/** As it is typed: digits only, without zeros in front. */
export const priceDigits = (text: string) => text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

/** What is wrong with the first group that cannot be saved. */
export const faultOf = (groups: GroupDraft[]) =>
  groups
    .map(({ name, min, max, options }) => {
      if (!name.trim()) return "A group has no name.";
      const label = `“${name.trim()}”`;
      if (options.length === 0) return `${label} has no options.`;
      if (options.some((option) => !option.name.trim())) return `An option of ${label} has no name.`;
      if (Number(min || 0) > options.length || Number(max || 0) > options.length)
        return `${label} has only ${options.length} to choose from.`;
      if (max.trim() && Number(min || 0) > Number(max)) return `The min of ${label} is above its max.`;
      return "";
    })
    .find(Boolean);
