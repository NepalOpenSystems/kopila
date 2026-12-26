// The app around this page, if there is one: a frame on the web, a web view on phones.
import type { PlayerMessage } from '@kopila/core';

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage(message: string): void };
  }
}

export function tellHost(message: PlayerMessage): void {
  const text = JSON.stringify(message);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
  else if (window.parent !== window) window.parent.postMessage(text, '*');
}
