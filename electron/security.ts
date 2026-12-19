import type { Session, WebContents } from 'electron';

const securedSessions = new WeakSet<Session>();

const contentSecurityPolicy = (development: boolean): string => {
  // React بيحتاج preamble مضمّن للتحديث السريع في التطوير بس.
  const scriptSources = development ? "'self' 'unsafe-inline'" : "'self'";
  const styleSources = development ? "'self' 'unsafe-inline'" : "'self'";
  const connectSources = development
    ? "'self' http://127.0.0.1:5173 ws://127.0.0.1:5173"
    : "'self'";

  return [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    `style-src ${styleSources}`,
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "object-src 'none'",
    "base-uri 'none'",
    "frame-src 'none'",
    "form-action 'self'",
  ].join('; ');
};

export const secureSession = (target: Session, devOrigin?: string): void => {
  if (securedSessions.has(target)) return;
  securedSessions.add(target);

  target.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  const urls = ['file://*/*', ...(devOrigin ? [`${devOrigin}/*`] : [])];
  target.webRequest.onHeadersReceived({ urls }, (details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [contentSecurityPolicy(Boolean(devOrigin))],
      },
    });
  });
};

export const secureWebContents = (contents: WebContents, devOrigin?: string): void => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  const rejectUntrustedNavigation = (event: Electron.Event, targetUrl: string): void => {
    let targetOrigin: string | undefined;
    try {
      targetOrigin = new URL(targetUrl).origin;
    } catch {
      event.preventDefault();
      return;
    }
    if (!devOrigin || targetOrigin !== new URL(devOrigin).origin) event.preventDefault();
  };
  contents.on('will-navigate', rejectUntrustedNavigation);
  contents.on('will-redirect', rejectUntrustedNavigation);
};
