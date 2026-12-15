'use client';

import React, { useEffect, useRef, useState } from 'react';
import { InternalReferenceImage } from '@/lib/referenceUtils';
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
} from 'lucide-react';

interface InternalReferencePanelProps {
  images: InternalReferenceImage[];
  onImagesChange: (next: InternalReferenceImage[]) => void;
  notes: string;
  onNotesChange: (next: string) => void;
  onClose?: () => void;
  readOnly?: boolean;
  /** Optional quick save button when used on the read/detail page */
  onQuickSave?: () => void;
  quickSaving?: boolean;
  hasUnsavedChanges?: boolean;
}

export function InternalReferencePanel({
  images,
  onImagesChange,
  notes,
  onNotesChange,
  onClose,
  readOnly = false,
  onQuickSave,
  quickSaving = false,
  hasUnsavedChanges = false,
}: InternalReferencePanelProps) {
  const [uploading, setUploading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<InternalReferenceImage | null>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imagesRef = useRef(images);
  imagesRef.current = images;

  const moveImage = (fromIdx: number, toIdx: number) => {
    if (readOnly || fromIdx === toIdx) return;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= images.length || toIdx >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onImagesChange(next);
  };

  const uploadImageFiles = async (files: File[], sourceLabel: string) => {
    if (readOnly || files.length === 0) return;
    const validFiles = files.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;

    for (const file of validFiles) {
      if (file.size > 4 * 1024 * 1024) {
        alert(`ไฟล์รูป "${file.name}" มีขนาดเกิน 4 MB กรุณาย่อขนาดก่อนอัปโหลด`);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: InternalReferenceImage[] = [];
      for (const file of validFiles) {
        const formData = new FormData();
        // Ensure clipboard-pasted images always have a valid extension
        const fileName =
          file.name && /\.[a-z0-9]+$/i.test(file.name)
            ? file.name
            : `clipboard-${Date.now()}.png`;
        formData.append('file', file, fileName);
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
        onImagesChange([...uploaded, ...imagesRef.current]);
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
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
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
      <aside className="no-print w-full xl:w-[340px] shrink-0 bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden xl:sticky xl:top-20">
        {/* Header */}
        <div className="px-4 py-3 bg-[#f3f6f4] border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <StickyNote className="w-4 h-4 text-slate-700 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-900 leading-tight truncate">
                เอกสารอ้างอิงภายใน
              </h3>
              <p className="text-[10px] text-slate-500">แสดงเฉพาะในเว็บ • ไม่ติดออก PDF</p>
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

        <div className="p-4 space-y-4">
          {/* Upload / Cmd+V Dropzone */}
          {!readOnly && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const files = Array.from(e.dataTransfer.files || []);
                if (files.length > 0) uploadImageFiles(files, 'ลากวางไฟล์');
              }}
              onClick={() => !uploading && fileInputRef.current?.click()}
              className="border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 rounded-lg p-3.5 text-center cursor-pointer transition"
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
                  <ImagePlus className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                  <div className="text-xs font-semibold text-slate-700">
                    กด{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[10px]">
                      Cmd+V
                    </kbd>{' '}
                    วางรูปแชท LINE ได้เลย
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    หรือคลิกเลือกรูป / ลากไฟล์มาวาง (ไม่เกิน 4 MB)
                  </p>
                </>
              )}
            </div>
          )}

          {/* Reference Images List */}
          {images.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>รูปอ้างอิง ({images.length})</span>
                <span className="text-[10px] font-normal text-slate-400">
                  {!readOnly && images.length > 1 ? 'ลากสลับลำดับได้ • คลิกรูปเพื่อขยาย' : 'คลิกรูปเพื่อขยาย'}
                </span>
              </div>
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    draggable={!readOnly && images.length > 1}
                    onDragStart={(e) => {
                      if (readOnly) return;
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
                      moveImage(draggedIdx, idx);
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`rounded-lg border overflow-hidden bg-slate-50 group transition ${
                      dragOverIdx === idx && draggedIdx !== idx
                        ? 'border-blue-500 ring-2 ring-blue-300'
                        : 'border-slate-200'
                    } ${draggedIdx === idx ? 'opacity-50' : ''}`}
                  >
                    <div
                      onClick={() => setZoomedImage(img)}
                      className="relative cursor-zoom-in bg-slate-100"
                    >
                      <img
                        src={img.url}
                        alt={img.caption || 'รูปอ้างอิงภายใน'}
                        className="w-full max-h-48 object-contain"
                      />
                      {images.length > 1 && (
                        <div className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/70 text-white text-[10px] font-mono font-bold">
                          {!readOnly && <GripVertical className="w-3 h-3 cursor-grab" />}
                          <span>#{idx + 1}</span>
                        </div>
                      )}
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                        {!readOnly && images.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveImage(idx, idx - 1);
                              }}
                              className="p-1 rounded bg-slate-900/75 hover:bg-slate-900 text-white disabled:opacity-35"
                              title="เลื่อนขึ้น"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === images.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveImage(idx, idx + 1);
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
                              onImagesChange(images.filter((x) => x.id !== img.id));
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
                          {img.caption || 'รูปอ้างอิงภายใน'}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={img.caption}
                          onChange={(e) =>
                            onImagesChange(
                              images.map((x) =>
                                x.id === img.id ? { ...x, caption: e.target.value } : x
                              )
                            )
                          }
                          placeholder="คำอธิบายรูป..."
                          className="w-full text-[11px] font-medium text-slate-800 bg-transparent outline-none focus:bg-slate-50 px-1 py-0.5 rounded"
                        />
                      )}
                      {img.createdAt && (
                        <div className="text-[10px] text-slate-400 px-1 mt-0.5">
                          {img.createdAt}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            readOnly && (
              <div className="text-center py-4 text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
                ยังไม่มีรูปอ้างอิงภายใน
              </div>
            )
          )}

          {/* General Internal Notes */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-700">
              บันทึกช่วยจำ / อ้างอิงราคาทุน
            </label>
            {readOnly ? (
              <div className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 whitespace-pre-line min-h-[72px]">
                {notes?.trim() ? notes : <span className="text-slate-400">ไม่มีบันทึกช่วยจำ</span>}
              </div>
            ) : (
              <textarea
                rows={5}
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder="จดที่มาของราคา ชื่อผู้รับเหมา หรือรายละเอียดอ้างอิงสำหรับทีมตรวจ..."
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-700 leading-relaxed focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
              />
            )}
          </div>

          {onQuickSave && !readOnly && (
            <button
              type="button"
              disabled={quickSaving || !hasUnsavedChanges}
              onClick={onQuickSave}
              className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition"
            >
              {quickSaving ? 'กำลังบันทึก...' : hasUnsavedChanges ? 'บันทึกข้อมูลอ้างอิงภายใน' : 'บันทึกแล้ว'}
            </button>
          )}
        </div>
      </aside>

      {/* Fullscreen Lightbox */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-6 cursor-zoom-out"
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
