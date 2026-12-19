import { useEffect, useState } from 'react';
import type { WindowStateSnapshot } from '../../shared/ipc.types';

export const useWindowState = (): WindowStateSnapshot | undefined => {
  const [state, setState] = useState<WindowStateSnapshot>();

  useEffect(() => {
    let receivedEvent = false;
    const unsubscribe = window.lab.onWindowState((snapshot) => {
      receivedEvent = true;
      setState(snapshot);
    });
    window.lab.getWindowState().then((snapshot) => {
      if (!receivedEvent) setState(snapshot);
    }).catch(() => undefined);
    return () => {
      receivedEvent = true;
      unsubscribe();
    };
  }, []);

  return state;
};
