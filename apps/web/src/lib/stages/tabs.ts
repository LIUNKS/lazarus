// The selection rules of the stage tabs (13-stage-tabs, Requirements 2 and 3). Pure module: no framework imports, no
// process.env. The selection lives in the URL fragment, so a shared link and the back button keep the stage.

export const STAGE_TAB_IDS = ['hex-scanner', 'seance-chamber', 'laboratory'] as const;
export type StageTabId = (typeof STAGE_TAB_IDS)[number];
export const DEFAULT_TAB: StageTabId = 'hex-scanner';

export const tabId = (id: StageTabId): string => `${id}-tab`;
export const panelId = (id: StageTabId): string => `${id}-panel`;

function isStageTabId(value: string): value is StageTabId {
  return (STAGE_TAB_IDS as readonly string[]).includes(value);
}

/** The id a fragment points to, decoded like the in-page links (`hashTarget` of 09); null when it cannot be decoded. */
function fragmentId(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * The tab that a fragment selects: a Stage_Id selects itself, and a fragment inside the Hex Scanner panel (the source
 * heading, a source line, or a curse of the list) selects the Hex Scanner. Anything else gives null: the caller keeps
 * the current tab, or uses DEFAULT_TAB on the first render.
 */
export function tabForHash(hash: string): StageTabId | null {
  const id = fragmentId(hash);
  if (id === null || id === '') return null;
  if (isStageTabId(id)) return id;
  if (id === 'source-heading' || /^source-line-\d+$/.test(id) || /^curse-.+$/.test(id)) return 'hex-scanner';
  return null;
}

/** The index a key moves to in a list of `count` tabs: arrows wrap around, Home and End go to the ends. */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  if (!Number.isInteger(count) || count <= 0) return null;
  const current = Number.isInteger(index) ? ((index % count) + count) % count : 0;
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
