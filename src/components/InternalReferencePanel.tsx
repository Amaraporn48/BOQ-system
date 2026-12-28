'use client';

import React, { useEffect, useRef, useState } from 'react';
import { InternalReferenceItem, serializeInternalReferences } from '@/lib/referenceUtils';
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, compressImageForUpload } from '@/lib/imageUpload';
import {
  StickyNote,
  ImagePlus,
  ZoomIn,
  Trash2,
  X,
  Loader2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Plus,
  Check,
} from 'lucide-react';

interface InternalReferencePanelProps {
  items: InternalReferenceItem[];
  onItemsChange: (next: InternalReferenceItem[]) => void;
  onClose?: () => void;
  readOnly?: boolean;
  /** When provided (existing document), automatically saves changes to the server without bumping Revision or version */
  documentId?: string;
}

export function InternalReferencePanel({
  items,
  onItemsChange,
  onClose,
  readOnly = false,
  documentId,
}: InternalReferencePanelProps) {
  const [uploading, setUploading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<InternalReferenceItem | null>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Safe debounced auto-save refs (never fires on initial mount, never races)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const documentIdRef = useRef(documentId);
  documentIdRef.current = documentId;

  const flushAutoSave = async () => {
    const docId = documentIdRef.current;
    if (!docId || readOnly) return;
    if (inFlightRef.current) {
      pendingSaveRef.current = true;
      return;
    }
    inFlightRef.current = true;
    pendingSaveRef.current = false;
    setSaveState('saving');
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          internalNotes: null,
          internalReferenceImages: serializeInternalReferences(itemsRef.current),
        }),
      });
      if (res.ok) {
        setSaveState('saved');
      } else {
        setSaveState('error');
      }
    } catch {
      setSaveState('error');
    } finally {
      inFlightRef.current = false;
      if (pendingSaveRef.current) {
        pendingSaveRef.current = false;
        flushAutoSave();
      }
    }
  };

  const commitChange = (next: InternalReferenceItem[], immediate = false) => {
    itemsRef.current = next;
    onItemsChange(next);
    if (!documentIdRef.current || readOnly) return;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setSaveState('saving');
    debounceTimerRef.current = setTimeout(() => {
      flushAutoSave();
    }, immediate ? 120 : 700);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (readOnly || fromIdx === toIdx) return;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= items.length || toIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitChange(next, true);
  };

  const addNoteBlock = () => {
    if (readOnly) return;
    const now = new Date().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newNote: InternalReferenceItem = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'note',
      caption: 'บันทึกช่วยจำ',
      content: '',
      createdAt: `เพิ่มเมื่อ ${now}`,
    };
    commitChange([...items, newNote], true);
  };

  const uploadImageFiles = async (files: File[], sourceLabel: string) => {
    if (readOnly || files.length === 0) return;
    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;

    for (const file of validFiles) {
      if (file.size > MAX_UPLOAD_BYTES) {
        alert(`ไฟล์รูป "${file.name}" มีขนาดเกิน ${MAX_UPLOAD_MB} MB กรุณาย่อขนาดก่อนอัปโหลด`);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: InternalReferenceItem[] = [];
      for (const file of validFiles) {
        const preparedFile = await compressImageForUpload(file);
        const formData = new FormData();
        const fileName =
          preparedFile.name && /\.[a-z0-9]+$/i.test(preparedFile.name)
            ? preparedFile.name
            : `clipboard-${Date.now()}.png`;
        formData.append('file', preparedFile, fileName);
        formData.append('prefix', 'ref');

        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok && data.url) {
          const now = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          uploaded.push({
            id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            type: 'image',
            url: data.url,
            caption:
              file.name && file.name !== 'image.png'
                ? file.name.replace(/\.[^.]+$/, '')
                : `รูปอ้างอิง (${now})`,
            createdAt: `${sourceLabel} • ${now}`,
          });
        } else {
          alert(data.error || 'อัปโหลดรูปอ้างอิงไม่สำเร็จ');
        }
      }

      if (uploaded.length > 0) {
        commitChange([...itemsRef.current, ...uploaded], true);
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ');
    } finally {
      setUploading(false);
    }
  };

  // Global Cmd+V / Ctrl+V image paste while the panel is mounted & editable
  useEffect(() => {
    if (readOnly) return;
    const handlePaste = (e: ClipboardEvent) => {
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < clipItems.length; i++) {
        if (clipItems[i].type.startsWith('image/')) {
          const f = clipItems[i].getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        uploadImageFiles(imageFiles, 'วางจากคลิปบอร์ด');
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [readOnly]);

  return (
    <>
      <div
        onClick={() => onClose?.()}
        className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-stretch sm:justify-end xl:static xl:inset-auto xl:z-auto xl:bg-transparent xl:backdrop-blur-none xl:block xl:w-[340px] xl:shrink-0"
      >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[85vh] sm:max-h-none sm:h-full sm:w-[380px] xl:w-[340px] xl:h-auto shrink-0 bg-white rounded-t-2xl sm:rounded-t-none sm:rounded-l-2xl xl:rounded-xl border border-slate-300 shadow-2xl xl:shadow-xs overflow-hidden flex flex-col xl:sticky xl:top-20"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 bg-[#f3f6f4]">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        {/* Header */}
        <div className="px-4 py-3 bg-[#f3f6f4] border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <StickyNote className="w-4 h-4 text-slate-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-900 leading-tight truncate">
                เอกสารอ้างอิงภายใน
              </h3>
              <p className="text-[10px] text-slate-500 flex items-center gap-1.5">
                <span>ไม่ติดออก PDF</span>
                {documentId && saveState === 'saving' && (
                  <span className="text-blue-600 font-semibold">• กำลังบันทึก...</span>
                )}
                {documentId && saveState === 'saved' && (
                  <span className="text-emerald-600 font-semibold inline-flex items-center gap-0.5">
                    • <Check className="w-2.5 h-2.5" /> บันทึกอัตโนมัติแล้ว
                  </span>
                )}
                {documentId && saveState === 'error' && (
                  <button
                    type="button"
                    onClick={flushAutoSave}
                    className="text-rose-600 font-semibold underline"
                  >
                    • บันทึกไม่สำเร็จ (กดลองใหม่)
                  </button>
                )}
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-200/70 text-slate-500 transition shrink-0"
              title="ซ่อนแผงอ้างอิง"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto flex-1 xl:overflow-visible">
          {/* Add Controls: Paste/Upload Image + Add Note Box */}
          {!readOnly && (
            <div className="space-y-2">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const files = Array.from(e.dataTransfer.files || []);
                  if (files.length > 0) uploadImageFiles(files, 'ลากวางไฟล์');
                }}
                onClick={() => !uploading && fileInputRef.current?.click()}
                className="border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 rounded-lg p-3 text-center cursor-pointer transition"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 0) uploadImageFiles(files, 'อัปโหลด');
                    e.target.value = '';
                  }}
                />
                {uploading ? (
                  <div className="flex items-center justify-center gap-2 py-1 text-blue-600 text-xs font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    กำลังอัปโหลดรูปภาพ...
                  </div>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                    <div className="text-xs font-semibold text-slate-700">
                      กด{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[10px]">
                        Cmd+V
                      </kbd>{' '}
                      วางรูปแชท LINE ได้เลย
                    </div>
                    <p className="text-[10.5px] text-slate-400 mt-0.5">
                      หรือคลิกเลือกรูป / ลากไฟล์มาวาง (ไม่เกิน {MAX_UPLOAD_MB} MB)
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={addNoteBlock}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5 text-slate-600" />
                <span>เพิ่มกล่องบันทึก</span>
              </button>
            </div>
          )}

          {/* Unified Reorderable List of Images & Note Boxes */}
          {items.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>รายการอ้างอิง ({items.length})</span>
                <span className="text-[10px] font-normal text-slate-400">
                  {!readOnly && items.length > 1
                    ? 'ลากหรือกด ↑↓ จัดลำดับได้'
                    : 'คลิกรูปเพื่อขยาย'}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    draggable={!readOnly && items.length > 1}
                    onDragStart={(e) => {
                      if (readOnly) return;
                      // Don't start drag when user is selecting text inside an input/textarea
                      const tag = (e.target as HTMLElement)?.tagName;
                      if (tag === 'INPUT' || tag === 'TEXTAREA') {
                        e.preventDefault();
                        return;
                      }
                      setDraggedIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragOver={(e) => {
                      if (readOnly || draggedIdx === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverIdx !== idx) setDragOverIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverIdx === idx) setDragOverIdx(null);
                    }}
                    onDrop={(e) => {
                      if (readOnly || draggedIdx === null) return;
                      e.preventDefault();
                      e.stopPropagation();
                      moveItem(draggedIdx, idx);
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`rounded-lg border overflow-hidden transition ${
                      dragOverIdx === idx && draggedIdx !== idx
                        ? 'border-blue-500 ring-2 ring-blue-300'
                        : 'border-slate-200'
                    } ${draggedIdx === idx ? 'opacity-50' : ''} ${
                      item.type === 'note' ? 'bg-white' : 'bg-slate-50 group'
                    }`}
                  >
                    {item.type === 'image' ? (
                      <>
                        <div
                          onClick={() => setZoomedImage(item)}
                          className="relative cursor-zoom-in bg-slate-100"
                        >
                          <img
                            src={item.url}
                            alt={item.caption || 'รูปอ้างอิงภายใน'}
                            className="w-full max-h-48 object-contain"
                          />
                          {items.length > 1 && (
                            <div className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/70 text-white text-[10px] font-mono font-bold">
                              {!readOnly && <GripVertical className="w-3 h-3 cursor-grab" />}
                              <span>#{idx + 1}</span>
                            </div>
                          )}
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                            {!readOnly && items.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveItem(idx, idx - 1);
                                  }}
                                  className="p-1 rounded bg-slate-900/75 hover:bg-slate-900 text-white disabled:opacity-35"
                                  title="เลื่อนขึ้น"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === items.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveItem(idx, idx + 1);
                                  }}
                                  className="p-1 rounded bg-slate-900/75 hover:bg-slate-900 text-white disabled:opacity-35"
                                  title="เลื่อนลง"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <span className="p-1 rounded bg-slate-900/75 text-white">
                              <ZoomIn className="w-3.5 h-3.5" />
                            </span>
                            {!readOnly && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  commitChange(items.filter((x) => x.id !== item.id), true);
                                }}
                                className="p-1 rounded bg-rose-600 hover:bg-rose-700 text-white"
                                title="ลบรูป"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="p-2 bg-white border-t border-slate-200">
                          {readOnly ? (
                            <div className="text-[11px] font-medium text-slate-800 px-1">
                              {item.caption || 'รูปอ้างอิงภายใน'}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={item.caption}
                              onChange={(e) =>
                                commitChange(
                                  items.map((x) =>
                                    x.id === item.id ? { ...x, caption: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="คำอธิบายรูป..."
                              className="w-full text-[11px] font-medium text-slate-800 bg-transparent outline-none focus:bg-slate-50 px-1 py-0.5 rounded"
                            />
                          )}
                          {item.createdAt && (
                            <div className="text-[10px] text-slate-400 px-1 mt-0.5">
                              {item.createdAt}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      /* Note Card Block */
                      <div>
                        <div className="px-2.5 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 min-w-0 flex-1">
                            {!readOnly && items.length > 1 && (
                              <GripVertical
                                className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0"
                                aria-label="ลากสลับลำดับ"
                              />
                            )}
                            {items.length > 1 && (
                              <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                                #{idx + 1}
                              </span>
                            )}
                            {readOnly ? (
                              <span className="text-[11px] font-semibold text-slate-700 truncate">
                                {item.caption || 'บันทึกช่วยจำ'}
                              </span>
                            ) : (
                              <input
                                type="text"
                                value={item.caption}
                                onChange={(e) =>
                                  commitChange(
                                    items.map((x) =>
                                      x.id === item.id ? { ...x, caption: e.target.value } : x
                                    )
                                  )
                                }
                                placeholder="หัวข้อบันทึก..."
                                className="w-full text-[11px] font-semibold text-slate-700 bg-transparent outline-none focus:bg-white px-1 py-0.5 rounded"
                              />
                            )}
                          </div>
                          {!readOnly && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              {items.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveItem(idx, idx - 1)}
                                    className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition"
                                    title="เลื่อนขึ้น"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === items.length - 1}
                                    onClick={() => moveItem(idx, idx + 1)}
                                    className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 transition"
                                    title="เลื่อนลง"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  commitChange(items.filter((x) => x.id !== item.id), true)
                                }
                                className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                                title="ลบกล่องบันทึกนี้"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="p-2">
                          {readOnly ? (
                            <div className="text-xs text-slate-700 whitespace-pre-line px-1 py-0.5">
                              {item.content?.trim() || (
                                <span className="text-slate-400">-</span>
                              )}
                            </div>
                          ) : (
                            <textarea
                              rows={3}
                              value={item.content || ''}
                              onChange={(e) =>
                                commitChange(
                                  items.map((x) =>
                                    x.id === item.id ? { ...x, content: e.target.value } : x
                                  )
                                )
                              }
                              placeholder="จดที่มาของราคา ชื่อช่าง หรือรายละเอียดอ้างอิง..."
                              className="w-full text-xs text-slate-700 leading-relaxed bg-transparent outline-none focus:bg-slate-50/70 p-1 rounded resize-y"
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-5 text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
              ยังไม่มีรูปหรือกล่องบันทึก — กด <strong className="text-slate-600">Cmd+V</strong> วางรูป หรือกด <strong className="text-slate-600">+ เพิ่มกล่องบันทึก</strong>
            </div>
          )}

          {!documentId && !readOnly && items.length > 0 && (
            <p className="text-[10.5px] text-slate-400 text-center">
              ข้อมูลอ้างอิงจะถูกบันทึกพร้อมเอกสารเมื่อกดบันทึกร่าง / ส่งรออนุมัติ
            </p>
          )}
        </div>
      </aside>
      </div>

      {/* Fullscreen Lightbox */}
      {zoomedImage && zoomedImage.url && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-[60] bg-slate-950/80 flex items-center justify-center p-4 sm:p-6 cursor-zoom-out"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden cursor-default"
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                {zoomedImage.caption || 'รูปอ้างอิงภายใน'}
              </span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={zoomedImage.url}
                alt={zoomedImage.caption || 'รูปอ้างอิงภายใน'}
                className="max-w-full max-h-[72vh] object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
