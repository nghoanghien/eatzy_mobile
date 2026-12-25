import { createContext, createElement, useContext, type Context, type ReactNode } from "react";
import { Platform, StyleSheet, Text, TextInput, type TextStyle } from "react-native";
import { getDisplayTextFix } from "./displayFontMetrics";
import { useTypedValue } from "./useTypedValue";

// `true` khi Text nằm trong một Text khác (RN không export công khai).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const TextAncestorContext = require("react-native/Libraries/Text/TextAncestor") as Context<boolean>;

type AnyProps = Record<string, unknown> & { style?: unknown; allowFontScaling?: boolean };
type Renderable = { render?: (props: AnyProps, ref: unknown) => unknown };

const isNumber = (v: unknown): v is number => typeof v === "number";
const firstNumber = (...values: unknown[]) => values.find(isNumber) ?? 0;

const FACES = ["Thin", "ExtraLight", "Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Black"];
/** Web chỉ khai báo EatzyMixedFont ở 100/300/400/600/700, trình duyệt tự lấy mức gần nhất cho phần còn lại. */
const ANTONIO_FACES = ["Thin", "Thin", "Light", "Regular", "Regular", "SemiBold", "Bold", "Bold", "Bold"];
/** Chữ nghiêng cũng là file riêng, chỉ nạp ba mức app có dùng. */
const ITALIC_FACES = ["Regular", "Regular", "Regular", "Regular", "Medium", "Medium", "Bold", "Bold", "Bold"];

/** Text cha đang in nghiêng: Text con đổi độ đậm vẫn phải lấy file nghiêng. */
const ItalicContext = createContext(false);

/**
 * Mỗi độ đậm là một file font riêng. Trả về đúng tên file và bỏ `fontWeight`, nếu không Android sẽ
 * tô đậm giả hoặc rơi về Roboto.
 */
function resolveFace({ fontFamily, fontWeight, fontStyle }: TextStyle, isParentItalic = false): TextStyle {
  // Class độ đậm đã ghi sẵn tên file ("Inter-Medium"), chỉ cần xử lý lại khi chữ nghiêng.
  const isInter = !fontFamily || fontFamily.startsWith("Inter");
  if (fontFamily !== "Antonio" && !isInter) {
    return fontWeight == null ? {} : { fontWeight: "normal" };
  }
  const namedFace = FACES.indexOf(fontFamily?.split("-")[1] ?? "");
  const weight = fontWeight === "bold" ? 700 : Number(fontWeight) || (namedFace >= 0 ? (namedFace + 1) * 100 : 400);
  const index = Math.min(8, Math.max(0, Math.round(weight / 100) - 1));
  if (fontFamily === "Antonio") return { fontFamily: `Antonio-${ANTONIO_FACES[index]}`, fontWeight: "normal", fontStyle: "normal" };
  const isItalic = fontStyle ? fontStyle === "italic" : isParentItalic;
  const face = isItalic ? `${ITALIC_FACES[index]}Italic` : FACES[index];
  return { fontFamily: `Inter-${face}`, fontWeight: "normal", fontStyle: "normal" };
}

/** Text lồng nhau thừa hưởng font của Text cha, nên chỉ đổi khi nó tự khai báo font hoặc độ đậm. */
function resolveNestedStyle(style: unknown, isParentItalic: boolean): unknown {
  const flat = (StyleSheet.flatten(style as TextStyle) ?? {}) as TextStyle;
  return flat.fontFamily || flat.fontWeight != null || flat.fontStyle ? [style, resolveFace(flat, isParentItalic)] : style;
}

function resolveTextStyle(style: unknown): unknown {
  const declared = (StyleSheet.flatten(style as TextStyle) ?? {}) as TextStyle;
  const face = resolveFace(declared);
  const flat = { ...declared, ...face };
  const base = [style, face, { includeFontPadding: false }];

  // Text có nền/viền riêng: thêm padding sẽ làm khung to ra, nên giữ nguyên.
  const hasBox = flat.backgroundColor != null || isNumber(flat.borderWidth);
  const hasAutoMargin = [flat.marginTop, flat.marginBottom, flat.marginVertical, flat.margin].some((m) => typeof m === "string");
  if (Platform.OS !== "android" || hasBox || hasAutoMargin || !flat.fontFamily?.startsWith("Antonio")) return base;

  const fix = getDisplayTextFix(flat.fontSize ?? 14, flat.lineHeight);
  if (!fix) return base;
  return [
    base,
    {
      paddingTop: firstNumber(flat.paddingTop, flat.paddingVertical, flat.padding) + fix.paddingTop,
      marginTop: firstNumber(flat.marginTop, flat.marginVertical, flat.margin) + fix.marginTop,
      marginBottom: firstNumber(flat.marginBottom, flat.marginVertical, flat.margin) + fix.marginBottom,
    },
  ];
}

let installed = false;

/**
 * Làm `Text`/`TextInput` hiển thị như trên web cho cả app: mặc định font Inter, bỏ qua cỡ chữ của hệ
 * thống (trình duyệt cũng không áp dụng nó cho `rem`), và không cắt dấu của font tiêu đề Antonio.
 * Gọi một lần ở đầu root layout, trước lần render đầu tiên.
 */
export function installWebText() {
  if (installed) return;
  installed = true;

  const text = Text as unknown as Renderable;
  const renderText = text.render;
  if (renderText) {
    text.render = function WebText(props, ref) {
      const isNested = useContext(TextAncestorContext);
      const isParentItalic = useContext(ItalicContext);
      const style = isNested ? resolveNestedStyle(props.style, isParentItalic) : resolveTextStyle(props.style);
      const node = renderText({ ...props, allowFontScaling: props.allowFontScaling ?? false, style }, ref);
      const isItalic = !isNested && (StyleSheet.flatten(props.style as TextStyle) ?? {}).fontStyle === "italic";
      return isItalic ? createElement(ItalicContext.Provider, { value: true }, node as ReactNode) : node;
    };
  }

  const input = TextInput as unknown as Renderable;
  const renderInput = input.render;
  if (renderInput) {
    input.render = function WebTextInput(props, ref) {
      const face = resolveFace((StyleSheet.flatten(props.style as TextStyle) ?? {}) as TextStyle);
      const style = [props.style, face, { includeFontPadding: false }];
      const typed = useTypedValue(props as Parameters<typeof useTypedValue>[0]);
      return renderInput({ ...props, ...typed, allowFontScaling: props.allowFontScaling ?? false, style }, ref);
    };
  }
}
