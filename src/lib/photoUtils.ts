/**
 * Utility functions for handling multiple site photos attached to a document revision.
 * Supports both legacy flat URL arrays (auto-chunked 2 per page) and v2 paged layouts with captions.
 */

export interface SitePhotoItem {
  id: string;
  url: string;
  caption: string;
}

export interface SitePhotoPage {
  id: string;
  photos: SitePhotoItem[];
}

interface SerializedPhotoPagesV2 {
  v: 2;
  pages: {
    photos: { url: string; caption?: string }[];
  }[];
}

function makePhotoId(seed: number): string {
  return `ph_${Date.now()}_${seed}_${Math.random().toString(36).slice(2, 6)}`;
}

function makePageId(seed: number): string {
  return `pg_${Date.now()}_${seed}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Parses sitePhotoUrl into structured A4 photo pages with captions.
 * Backwards-compatible with legacy string[], comma-separated URLs, or single URL (chunks 2 per page).
 */
export function parseSitePhotoPages(raw?: string | null): SitePhotoPage[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      const parsed = JSON.parse(trimmed);

      // v2 paged format
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Array.isArray(parsed.pages)) {
        const pages: SitePhotoPage[] = [];
        let seed = 0;
        for (const p of parsed.pages) {
          if (!p || !Array.isArray(p.photos)) continue;
          const items: SitePhotoItem[] = [];
          for (const it of p.photos) {
            const url = typeof it === 'string' ? it : it?.url;
            if (!url || typeof url !== 'string' || !url.trim()) continue;
            items.push({
              id: makePhotoId(++seed),
              url: url.trim(),
              caption: typeof it === 'object' && typeof it.caption === 'string' ? it.caption : '',
            });
          }
          if (items.length > 0) {
            pages.push({ id: makePageId(pages.length + 1), photos: items });
          }
        }
        return pages;
      }

      // Legacy JSON array of URLs or { url, caption }
      if (Array.isArray(parsed)) {
        const flat: SitePhotoItem[] = [];
        let seed = 0;
        for (const item of parsed) {
          const url = typeof item === 'string' ? item : item?.url;
          if (!url || typeof url !== 'string' || !url.trim()) continue;
          flat.push({
            id: makePhotoId(++seed),
            url: url.trim(),
            caption: typeof item === 'object' && typeof item.caption === 'string' ? item.caption : '',
          });
        }
        const pages: SitePhotoPage[] = [];
        for (let i = 0; i < flat.length; i += 2) {
          pages.push({
            id: makePageId(pages.length + 1),
            photos: flat.slice(i, i + 2),
          });
        }
        return pages;
      }

      if (parsed && typeof parsed.url === 'string' && parsed.url.trim()) {
        return [
          {
            id: makePageId(1),
            photos: [
              {
                id: makePhotoId(1),
                url: parsed.url.trim(),
                caption: typeof parsed.caption === 'string' ? parsed.caption : '',
              },
            ],
          },
        ];
      }
    } catch {
      // fall through to plain/comma-separated URL parsing
    }
  }

  const urls = trimmed.includes(',')
    ? trimmed.split(',').map((s) => s.trim()).filter(Boolean)
    : [trimmed];

  const pages: SitePhotoPage[] = [];
  let seed = 0;
  for (let i = 0; i < urls.length; i += 2) {
    pages.push({
      id: makePageId(pages.length + 1),
      photos: urls.slice(i, i + 2).map((url) => ({
        id: makePhotoId(++seed),
        url,
        caption: '',
      })),
    });
  }
  return pages;
}

/**
 * Serializes structured photo pages into compact v2 JSON for DocumentRevision.sitePhotoUrl.
 * Returns null if there are no photos.
 */
export function serializeSitePhotoPages(pages: SitePhotoPage[]): string | null {
  const cleanPages = (pages || [])
    .map((p) => ({
      photos: (p.photos || [])
        .filter((ph) => ph && typeof ph.url === 'string' && ph.url.trim() !== '')
        .map((ph) => {
          const caption = (ph.caption || '').trim();
          return caption ? { url: ph.url.trim(), caption } : { url: ph.url.trim() };
        }),
    }))
    .filter((p) => p.photos.length > 0);

  if (cleanPages.length === 0) return null;

  const payload: SerializedPhotoPagesV2 = {
    v: 2,
    pages: cleanPages,
  };
  return JSON.stringify(payload);
}

/**
 * Backwards-compatible flat URL parser.
 */
export function parseSitePhotos(raw?: string | null): string[] {
  return parseSitePhotoPages(raw).flatMap((p) => p.photos.map((ph) => ph.url));
}

export function serializeSitePhotos(photos: string[]): string | null {
  const clean = photos.map((p) => p.trim()).filter(Boolean);
  if (clean.length === 0) return null;
  return JSON.stringify(clean);
}
