/**
 * Số đo (theo em) của Antonio đã ghép Big Shoulders, lấy từ bảng `hhea`/`head` của file font.
 * `inkTop`: đỉnh của chữ hoa hai dấu cao nhất (Ấ, Ề, Ổ) tính từ baseline.
 */
const ASCENT = 2365 / 2048;
const DESCENT = 285 / 2048;
const INK_TOP = 2420 / 2048;

export interface DisplayTextFix {
  /** Khoảng trống phía trên để dấu không bị cắt. */
  paddingTop: number;
  /** Bù lại `paddingTop` và đưa baseline về đúng chỗ trình duyệt đặt. */
  marginTop: number;
  marginBottom: number;
}

/**
 * CSS chia đều phần line-height hụt lên trên và dưới, chữ tràn ra ngoài dòng vẫn được vẽ.
 * Android và iOS thì trừ hết vào phía trên rồi cắt theo khung của Text, nên "CƠM TẤM" mất dấu và chữ bị
 * nhích lên. Hàm này tính padding/margin để kích thước layout không đổi mà chữ nằm và hiện như web.
 */
export function getDisplayTextFix(fontSize: number, lineHeight?: number): DisplayTextFix | null {
  const natural = (ASCENT + DESCENT) * fontSize;
  const height = lineHeight ?? natural;

  const isSqueezed = height < natural;
  const androidBaseline = isSqueezed ? height - DESCENT * fontSize : (height - natural) / 2 + ASCENT * fontSize;
  const webBaseline = height / 2 + ((ASCENT - DESCENT) / 2) * fontSize;

  const paddingTop = Math.max(0, Math.ceil(INK_TOP * fontSize - androidBaseline));
  const shift = isSqueezed ? Math.round((webBaseline - androidBaseline) * 2) / 2 : 0;
  if (paddingTop === 0 && shift === 0) return null;
  return { paddingTop, marginTop: shift - paddingTop, marginBottom: -shift };
}
