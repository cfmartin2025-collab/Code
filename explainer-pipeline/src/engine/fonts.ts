/** Bundled fonts (OFL) so renders are identical on any machine, no network needed. */
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/jetbrains-mono/800.css';
import { useState } from 'react';
import { continueRender, delayRender } from 'remotion';

let loaded: Promise<unknown> | null = null;
function loadAll() {
  if (!loaded) {
    const specs = ['400 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter', '400 20px "JetBrains Mono"', '700 20px "JetBrains Mono"', '800 20px "JetBrains Mono"'];
    loaded = Promise.all(specs.map((s) => document.fonts.load(s)));
  }
  return loaded;
}

/** Blocks the frame capture until fonts are ready (avoids fallback-font frames). */
export function useFonts() {
  const [handle] = useState(() => {
    const h = delayRender('fonts');
    loadAll().then(() => continueRender(h)).catch(() => continueRender(h));
    return h;
  });
  return handle;
}
