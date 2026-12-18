import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Button } from '../../components/ui/button';
import { cascade, fit, tileHorizontal, type MdiArea, type MdiChildDoc } from './layout';

interface PointerAction {
  id: string;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  rect: MdiChildDoc['rect'];
}

const rem = (value: number): string => `${value / 16}rem`;

export const W03MdiContainer = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<PointerAction | null>(null);
  const nextId = useRef(1);
  const [area, setArea] = useState<MdiArea>({ width: 640, height: 360 });
  const [documents, setDocuments] = useState<MdiChildDoc[]>([]);
  const [activeId, setActiveId] = useState<string | undefined>();
  const [layoutMessage, setLayoutMessage] = useState('اسحب عنوان أي مستند أو استخدم أزرار الترتيب.');

  useEffect(() => {
    const measure = (): void => {
      const bounds = containerRef.current?.getBoundingClientRect();
      if (bounds && bounds.width > 0 && bounds.height > 0) {
        setArea({ width: bounds.width, height: bounds.height });
        setDocuments((current) => current.map((document) => ({
          ...document,
          rect: fit(document.rect, bounds.width, bounds.height),
          restoreRect: document.restoreRect ? fit(document.restoreRect, bounds.width, bounds.height) : undefined,
        })));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const announce = (event: 'add' | 'cascade' | 'tile' | 'minimize' | 'restore' | 'closeAll'): void => {
    window.lab.sendControl({ op: 'mdi-event', event });
  };

  const addDocument = (): void => {
    const id = `mdi-${nextId.current++}`;
    const index = nextId.current - 2;
    const rect = fit({ x: index * 24, y: index * 24, w: 240, h: 140 }, area.width, area.height);
    setDocuments((current) => [...current, { id, title: `مستند ${index + 1}`, rect, minimized: false, zOrder: current.length + 1 }]);
    setActiveId(id);
    announce('add');
  };

  const applyCascade = (): void => {
    setDocuments((current) => cascade(current, area));
    setLayoutMessage('اترتبت المستندات المفتوحة بشكل متتالي.');
    announce('cascade');
  };

  const applyTile = (): void => {
    setDocuments((current) => {
      const result = tileHorizontal(current, area);
      setLayoutMessage(result.reason ?? 'اتوزعت المستندات المفتوحة أفقيًا، وآخر صف أخد باقي المساحة.');
      if (result.reason) return cascade(current, area);
      return result.documents;
    });
    announce('tile');
  };

  const minimize = (id: string): void => {
    setDocuments((current) => current.map((document) => document.id === id
      ? { ...document, minimized: true, restoreRect: document.rect }
      : document));
    setActiveId(undefined);
    announce('minimize');
  };

  const restore = (id: string): void => {
    setDocuments((current) => current.map((document) => document.id === id
      ? { ...document, minimized: false, rect: fit(document.restoreRect ?? document.rect, area.width, area.height), restoreRect: undefined }
      : document));
    setActiveId(id);
    announce('restore');
  };

  const closeAll = (): void => {
    setDocuments([]);
    setActiveId(undefined);
    setLayoutMessage('اتقفلت كل المستندات، بما فيها المصغّرة.');
    announce('closeAll');
  };

  const beginAction = (event: PointerEvent<HTMLElement>, document: MdiChildDoc, mode: PointerAction['mode']): void => {
    event.preventDefault();
    event.stopPropagation();
    setActiveId(document.id);
    actionRef.current = {
      id: document.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      rect: document.rect,
    };
  };

  const moveAction = (event: PointerEvent<HTMLDivElement>): void => {
    const action = actionRef.current;
    if (!action) return;
    const deltaX = event.clientX - action.startX;
    const deltaY = event.clientY - action.startY;
    setDocuments((current) => current.map((document) => {
      if (document.id !== action.id) return document;
      const next = action.mode === 'move'
        ? { ...action.rect, x: action.rect.x + deltaX, y: action.rect.y + deltaY }
        : { ...action.rect, w: action.rect.w + deltaX, h: action.rect.h + deltaY };
      return { ...document, rect: fit(next, area.width, area.height) };
    }));
  };

  const endAction = (): void => { actionRef.current = null; };

  return (
    <section className="winforms-simulation" aria-label="تجربة حاوية المستندات المتعددة">
      <h2>حاوية مستندات متعددة (محاكاة)</h2>
      <div className="winforms-simulation__actions">
        <Button type="button" onClick={addDocument}>إضافة مستند</Button>
        <Button type="button" onClick={applyCascade}>ترتيب متتالي</Button>
        <Button type="button" onClick={applyTile}>ترتيب أفقي</Button>
        <Button type="button" onClick={closeAll}>إغلاق الكل</Button>
      </div>
      <div ref={containerRef} className="mdi-container" dir="ltr" role="region" aria-label="مساحة مستندات MDI" onPointerMove={moveAction} onPointerUp={endAction} onPointerCancel={endAction}>
        {documents.filter((document) => !document.minimized).map((document) => (
          <article
            key={document.id}
            className="mdi-child"
            dir="ltr"
            data-active={document.id === activeId}
            onPointerDown={() => setActiveId(document.id)}
            style={{
              transform: `translate3d(${rem(document.rect.x)}, ${rem(document.rect.y)}, 0)`,
              inlineSize: rem(document.rect.w),
              blockSize: rem(document.rect.h),
              zIndex: document.id === activeId ? documents.length + 1 : document.zOrder,
            }}
          >
            <header className="mdi-child__titlebar" dir="rtl" onPointerDown={(event) => beginAction(event, document, 'move')}>
              <strong>{document.title}</strong>
              <span className="mdi-child__actions">
                <button type="button" aria-label={`تصغير ${document.title}`} onPointerDown={(event) => event.stopPropagation()} onClick={() => minimize(document.id)}>−</button>
                <button type="button" aria-label={`إغلاق ${document.title}`} onPointerDown={(event) => event.stopPropagation()} onClick={() => setDocuments((current) => current.filter((item) => item.id !== document.id))}>×</button>
              </span>
            </header>
            <p dir="rtl">محتوى تجريبي مستقل داخل الحاوية.</p>
            <button
              className="mdi-child__resize"
              type="button"
              aria-label={`تغيير حجم ${document.title}`}
              onPointerDown={(event) => beginAction(event, document, 'resize')}
            >
              ◢
            </button>
          </article>
        ))}
      </div>
      {documents.some((document) => document.minimized) ? (
        <div className="mdi-minimized" aria-label="المستندات المصغّرة">
          {documents.filter((document) => document.minimized).map((document) => (
            <Button key={document.id} type="button" onClick={() => restore(document.id)}>استعادة {document.title}</Button>
          ))}
        </div>
      ) : null}
      <p role="status" aria-live="polite">{layoutMessage}</p>
    </section>
  );
};
