export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MdiChildDoc {
  id: string;
  title: string;
  rect: Rect;
  minimized: boolean;
  restoreRect?: Rect;
  zOrder: number;
}

export interface MdiArea {
  width: number;
  height: number;
}

export interface TileResult {
  documents: MdiChildDoc[];
  reason?: string;
}

const finiteOrZero = (value: number): number => Number.isFinite(value) ? value : 0;

export const fit = (document: Rect, width: number, height: number): Rect => {
  const areaWidth = Math.max(0, finiteOrZero(width));
  const areaHeight = Math.max(0, finiteOrZero(height));
  const w = Math.min(areaWidth, Math.max(0, finiteOrZero(document.w)));
  const h = Math.min(areaHeight, Math.max(0, finiteOrZero(document.h)));
  const maxX = areaWidth - w;
  const maxY = areaHeight - h;
  return {
    x: Math.min(maxX, Math.max(0, finiteOrZero(document.x))),
    y: Math.min(maxY, Math.max(0, finiteOrZero(document.y))),
    w,
    h,
  };
};

export const cascade = (documents: readonly MdiChildDoc[], area: MdiArea): MdiChildDoc[] => {
  const visible = documents.filter((document) => !document.minimized);
  const lastIndex = visible.length - 1;
  let visibleIndex = 0;
  return documents.map((document) => {
    if (document.minimized) return { ...document };
    const offset = (visibleIndex++ % Math.max(1, lastIndex + 1)) * 24;
    const base = document.rect;
    return { ...document, rect: fit({ ...base, x: offset, y: offset }, area.width, area.height) };
  });
};

export const tileHorizontal = (documents: readonly MdiChildDoc[], area: MdiArea): TileResult => {
  const visible = documents.filter((document) => !document.minimized);
  if (visible.length === 0) return { documents: documents.map((document) => ({ ...document })) };

  const availableHeight = Math.max(0, finiteOrZero(area.height));
  const rowHeight = Math.floor(availableHeight / visible.length);
  if (rowHeight < 40) {
    return {
      documents: documents.map((document) => ({ ...document })),
      reason: 'ارتفاع الصف أقل من المساحة اللازمة لشريط عنوان المستند؛ الترتيب المتتالي أوضح.',
    };
  }

  const rowRemainder = availableHeight - rowHeight * visible.length;
  let visibleIndex = 0;
  const tiled = documents.map((document) => {
    if (document.minimized) return { ...document };
    const index = visibleIndex++;
    const h = rowHeight + (index === visible.length - 1 ? rowRemainder : 0);
    return {
      ...document,
      rect: fit({ x: 0, y: rowHeight * index, w: area.width, h }, area.width, area.height),
    };
  });
  return { documents: tiled };
};
