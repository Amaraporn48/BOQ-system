export interface InternalReferenceItem {
  id: string;
  type: 'image' | 'note';
  /** Image URL (for type === 'image') */
  url?: string;
  /** Caption for image OR optional heading for note */
  caption: string;
  /** Note body text (for type === 'note') */
  content?: string;
  createdAt?: string;
}

// Keep backwards-compatible alias
export type InternalReferenceImage = InternalReferenceItem;

export function parseInternalReferences(
  raw?: string | null,
  legacyNotes?: string | null
): InternalReferenceItem[] {
  const result: InternalReferenceItem[] = [];
  const trimmed = (raw || '').trim();

  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        parsed.forEach((item, idx) => {
          if (typeof item === 'string' && item.trim()) {
            result.push({
              id: `ref_${idx}`,
              type: 'image',
              url: item.trim(),
              caption: '',
            });
            return;
          }
          if (!item || typeof item !== 'object') return;
          if (item.type === 'note') {
            result.push({
              id: String(item.id || `note_${idx}`),
              type: 'note',
              caption: typeof item.caption === 'string' ? item.caption : 'บันทึกช่วยจำ',
              content: typeof item.content === 'string' ? item.content : '',
              createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
            });
          } else if (typeof item.url === 'string' && item.url.trim()) {
            result.push({
              id: String(item.id || `ref_${idx}`),
              type: 'image',
              url: item.url.trim(),
              caption: typeof item.caption === 'string' ? item.caption : '',
              createdAt: typeof item.createdAt === 'string' ? item.createdAt : undefined,
            });
          }
        });
      }
    } catch {
      // ignore invalid JSON
    }
  }

  // Backwards compatibility: if a document had legacy internalNotes and no note blocks yet, surface it as a note block
  const hasNoteBlock = result.some((r) => r.type === 'note');
  if (!hasNoteBlock && legacyNotes && legacyNotes.trim()) {
    result.push({
      id: 'legacy_note',
      type: 'note',
      caption: 'บันทึกช่วยจำ / อ้างอิงราคาทุน',
      content: legacyNotes.trim(),
    });
  }

  return result;
}

export function serializeInternalReferences(items: InternalReferenceItem[]): string | null {
  const clean = (items || [])
    .filter((it) => {
      if (!it) return false;
      if (it.type === 'note') {
        return Boolean((it.content || '').trim() || (it.caption || '').trim());
      }
      return Boolean(typeof it.url === 'string' && it.url.trim() !== '');
    })
    .map((it) => {
      if (it.type === 'note') {
        return {
          id: it.id || `note_${Date.now()}`,
          type: 'note' as const,
          caption: (it.caption || '').trim() || 'บันทึกช่วยจำ',
          content: it.content || '',
          ...(it.createdAt ? { createdAt: it.createdAt } : {}),
        };
      }
      return {
        id: it.id || `ref_${Date.now()}`,
        type: 'image' as const,
        url: (it.url || '').trim(),
        caption: (it.caption || '').trim(),
        ...(it.createdAt ? { createdAt: it.createdAt } : {}),
      };
    });

  if (clean.length === 0) return null;
  return JSON.stringify(clean);
}
