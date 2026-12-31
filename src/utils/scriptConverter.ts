import * as OpenCC from 'opencc-js';

export type ScriptMode = 'traditional' | 'simplified';

let toSimplifiedFn: ((text: string) => string) | null = null;
let toTraditionalFn: ((text: string) => string) | null = null;

function getConverter(target: ScriptMode): (text: string) => string {
  if (target === 'simplified') {
    if (!toSimplifiedFn) {
      toSimplifiedFn = OpenCC.Converter({ from: 'tw', to: 'cn' });
    }
    return toSimplifiedFn;
  }
  if (!toTraditionalFn) {
    toTraditionalFn = OpenCC.Converter({ from: 'cn', to: 'tw' });
  }
  return toTraditionalFn;
}

export function convertScript(text: string, target: ScriptMode): string {
  if (!text) return text;
  try {
    return getConverter(target)(text);
  } catch {
    return text;
  }
}
