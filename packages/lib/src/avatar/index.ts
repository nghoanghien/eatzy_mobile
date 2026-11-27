const DRAWINGS = "https://api.dicebear.com/7.x/avataaars/svg";
const FRIENDLY =
  "&mouth=smile,default,twinkle&eyes=default,happy,squint,wink&eyebrows=default,defaultNatural,raisedExcited" +
  "&skinColor=edb98a,ffdbb4,d08b5b&hairColor=2c1b18,4a312c,724133,a55728&facialHairColor=2c1b18,4a312c";
const HAIR: Record<string, string> = {
  FEMALE:
    "&top=bigHair,bob,bun,curly,curvy,longButNotTooLong,miaWallace,straight01,straight02,straightAndStrand&facialHairProbability=0",
  MALE: "&top=shaggy,shortCurly,shortFlat,shortRound,shortWaved,sides,theCaesar,theCaesarAndSidePart&facialHairProbability=15",
};

/** The same short text for the same name each time. The name itself does not go to the site that draws. */
const keyOf = (name: string) => {
  let hash = 0x811c9dc5;
  for (const c of name.trim().toLowerCase().normalize("NFC"))
    hash = Math.imul(hash ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return hash.toString(36);
};

/** Reviews come without a gender. A middle name often tells which drawing fits; without one, nobody gets a beard. */
const hairOf = (name: string, gender?: string | null) => {
  const known = HAIR[gender?.toUpperCase() ?? ""];
  if (known) return known;
  const middle = name.trim().toLowerCase().normalize("NFC").split(/\s+/).slice(1, -1);
  if (middle.includes("thị")) return HAIR.FEMALE;
  if (middle.includes("văn")) return HAIR.MALE;
  return "&facialHairProbability=0";
};

/** A drawn portrait for who has no photo: always the same one for a name, with hair to go with the gender if known. */
export const drawnAvatar = (name?: string | null, gender?: string | null) =>
  `${DRAWINGS}?seed=${keyOf(name ?? "")}${FRIENDLY}${hairOf(name ?? "", gender)}`;

/** The address of a photo; none for the grey pictures with a word on them that stand in for a missing one. */
export const realPhoto = (uri?: string | null) =>
  uri && !/^https?:\/\/(via\.)?placehold/i.test(uri) ? uri : undefined;

/** The photo of a person, or a drawing of who has none. */
export const personPhoto = (uri?: string | null, name?: string | null, gender?: string | null) =>
  realPhoto(uri) ?? drawnAvatar(name, gender);
