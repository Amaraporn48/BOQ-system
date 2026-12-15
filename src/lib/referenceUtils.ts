export interface InternalReferenceImage {
  id: string;
  url: string;
  caption: string;
  createdAt?: string;
}

export function parseInternalReferences(raw?: string | null): InternalReferenceImage[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => {
        if (typeof item === 'string' && item.trim()) {
          return {
            id: `ref_${idx}`,
            url: item.trim(),
            caption: '',
          };
        }
        if (item && typeof item.url === 'string' && item.url.trim()) {
          return {
            id: String(item.id || `ref_${idx}`),
            url: item.url.trim(),
            caption: typeof item.caption === 'string' ? item.caption : '',
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
          };
        }
        return null;
      })
      .filter((x): x is InternalReferenceImage => x !== null);
  } catch {
    return [];
  }
}

export function serializeInternalReferences(items: InternalReferenceImage[]): string | null {
  const clean = (items || [])
    .filter((it) => it && typeof it.url === 'string' && it.url.trim() !== '')
    .map((it) => ({
      id: it.id || `ref_${Date.now()}`,
      url: it.url.trim(),
      caption: (it.caption || '').trim(),
      ...(it.createdAt ? { createdAt: it.createdAt } : {}),
    }));
  if (clean.length === 0) return null;
  return JSON.stringify(clean);
}
