import type { Session, WebContents } from 'electron';
import { describe, expect, it, vi } from 'vitest';
import { secureSession, secureWebContents } from '../../electron/security';

const makeSession = () => {
  let headersHandler: ((details: { responseHeaders?: Record<string, string[]> }, callback: (response: unknown) => void) => void) | undefined;
  const setPermissionRequestHandler = vi.fn();
  const onHeadersReceived = vi.fn((_filter: unknown, handler: typeof headersHandler) => { headersHandler = handler; });
  const session = {
    setPermissionRequestHandler,
    webRequest: { onHeadersReceived },
  } as unknown as Session & {
    setPermissionRequestHandler: typeof setPermissionRequestHandler;
    webRequest: { onHeadersReceived: typeof onHeadersReceived };
    captureHeadersHandler: () => typeof headersHandler;
  };
  session.captureHeadersHandler = () => headersHandler;
  return session;
};

const makeWebContents = () => ({
  setWindowOpenHandler: vi.fn(),
  on: vi.fn(),
}) as unknown as WebContents & {
  setWindowOpenHandler: ReturnType<typeof vi.fn>;
  on: ReturnType<typeof vi.fn>;
};

describe('حدود الأمان المحلية', () => {
  it('بيطبق CSP الإنتاج ويرفض الصلاحيات وبيسجل السياسة مرة واحدة', () => {
    const session = makeSession();
    secureSession(session);
    secureSession(session);

    expect(session.setPermissionRequestHandler).toHaveBeenCalledOnce();
    expect(session.webRequest.onHeadersReceived).toHaveBeenCalledOnce();
    const denyPermission = session.setPermissionRequestHandler.mock.calls[0][0];
    const permissionCallback = vi.fn();
    denyPermission({}, 'notifications', permissionCallback);
    expect(permissionCallback).toHaveBeenCalledWith(false);

    const callback = vi.fn();
    session.captureHeadersHandler()?.({ responseHeaders: { 'Content-Type': ['text/html'] } }, callback);
    const csp = (callback.mock.calls[0][0] as { responseHeaders: Record<string, string[]> })
      .responseHeaders['Content-Security-Policy'][0];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain('unsafe-eval');
  });

  it('بيرفض النوافذ المنبثقة والتنقل خارج origin التطوير المسموح', () => {
    const contents = makeWebContents();
    secureWebContents(contents, 'http://127.0.0.1:5173');

    const popupHandler = contents.setWindowOpenHandler.mock.calls[0][0];
    expect(popupHandler()).toEqual({ action: 'deny' });
    const navigateHandler = contents.on.mock.calls.find(([event]) => event === 'will-navigate')?.[1];
    const prevented = vi.fn();
    navigateHandler({ preventDefault: prevented }, 'https://example.com/');
    expect(prevented).toHaveBeenCalledOnce();

    const allowed = vi.fn();
    navigateHandler({ preventDefault: allowed }, 'http://127.0.0.1:5173/#/');
    expect(allowed).not.toHaveBeenCalled();
  });
});
