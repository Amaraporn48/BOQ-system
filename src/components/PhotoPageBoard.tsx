'use client';

import React, { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Trash2,
  Plus,
  Pencil,
  GripVertical,
  LayoutGrid,
} from 'lucide-react';
import { SitePhotoItem, SitePhotoPage } from '@/lib/photoUtils';
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, compressImageForUpload } from '@/lib/imageUpload';
import { PhotoMarkupModal } from './PhotoMarkupModal';

export type PhotoPageLayout = 1 | 2 | 3 | 4 | 6;
export type PhotoBoardItem = SitePhotoItem;
export type PhotoBoardPage = SitePhotoPage;

interface PhotoPageBoardProps {
  pages: SitePhotoPage[];
  onChange: (pages: SitePhotoPage[]) => void;
  /** Upload files & drawn images to /api/upload (true in real app, false for offline demo). */
  useServerUpload?: boolean;
}

const AUTO_SPLIT_OPTIONS: PhotoPageLayout[] = [1, 2, 3, 4, 6];

export function getAutoGridColsClass(photoCount: number): string {
  if (photoCount <= 2) return 'grid-cols-1';
  return 'grid-cols-2';
}

async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/jpeg' });
}

export function PhotoPageBoard({
  pages,
  onChange,
  useServerUpload = true,
}: PhotoPageBoardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pageUploadTargetRef = useRef<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [savingMarkup, setSavingMarkup] = useState(false);
  const [dragState, setDragState] = useState<{
    photoId: string;
    fromPageId: string;
  } | null>(null);
  const [hoverPageId, setHoverPageId] = useState<string | null>(null);
  const [hoverPhotoId, setHoverPhotoId] = useState<string | null>(null);
  const [editingPhoto, setEditingPhoto] = useState<{
    pageId: string;
    photo: SitePhotoItem;
    label: string;
  } | null>(null);

  const totalPhotos = pages.reduce((sum, p) => sum + p.photos.length, 0);

  // Global sequential numbering ("รูปที่ 1", "รูปที่ 2", ...)
  const photoNumberMap = new Map<string, number>();
  let counter = 0;
  for (const p of pages) {
    for (const ph of p.photos) {
      photoNumberMap.set(ph.id, ++counter);
    }
  }

  const uploadSingleFile = async (file: File): Promise<string | null> => {
    if (!useServerUpload) {
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
    }

    const preparedFile = await compressImageForUpload(file);
    const formData = new FormData();
    formData.append('file', preparedFile);
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    if (res.status === 413) {
      alert(`ไฟล์ "${file.name}" มีขนาดใหญ่เกินกว่าที่เซิร์ฟเวอร์รองรับ (ไม่เกิน ${MAX_UPLOAD_MB} MB)`);
      return null;
    }
    const data = await res.json();
    if (!res.ok || !data?.url) {
      alert(data?.error || `อัปโหลดไฟล์ "${file.name}" ไม่สำเร็จ`);
      return null;
    }
    return data.url;
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        alert(`ไฟล์รูปภาพ "${file.name}" มีขนาดเกิน ${MAX_UPLOAD_MB} MB กรุณาเลือกรูปภาพขนาดไม่เกิน ${MAX_UPLOAD_MB} MB`);
        return;
      }
    }

    setUploading(true);
    try {
      const newItems: SitePhotoItem[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const url = await uploadSingleFile(file);
        if (url) {
          newItems.push({
            id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            url,
            caption: '',
          });
        }
      }
      if (newItems.length === 0) return;

      const targetPageId = pageUploadTargetRef.current;
      pageUploadTargetRef.current = null;

      if (targetPageId) {
        onChange(
          pages.map((p) =>
            p.id === targetPageId ? { ...p, photos: [...p.photos, ...newItems] } : p
          )
        );
        return;
      }

      // Global upload: default 2 photos per page (fills last page up to 2 first)
      const nextPages = pages.map((p) => ({ ...p, photos: [...p.photos] }));
      const remaining = [...newItems];

      if (nextPages.length === 0) {
        nextPages.push({
          id: `pg_${Date.now()}_0`,
          photos: [],
        });
      }

      const last = nextPages[nextPages.length - 1];
      while (last.photos.length < 2 && remaining.length > 0) {
        last.photos.push(remaining.shift()!);
      }

      let idx = 1;
      while (remaining.length > 0) {
        nextPages.push({
          id: `pg_${Date.now()}_${idx++}`,
          photos: remaining.splice(0, 2),
        });
      }

      onChange(nextPages);
    } catch (err) {
      console.error('Upload photo error:', err);
      alert('เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ');
    } finally {
      setUploading(false);
    }
  };

  const handleAutoDistribute = (perPage: PhotoPageLayout) => {
    const allPhotos = pages.flatMap((p) => p.photos);
    if (allPhotos.length === 0) return;
    const nextPages: SitePhotoPage[] = [];
    for (let i = 0; i < allPhotos.length; i += perPage) {
      nextPages.push({
        id: `pg_${Date.now()}_${i}`,
        photos: allPhotos.slice(i, i + perPage),
      });
    }
    onChange(nextPages);
  };

  const handleAddEmptyPage = () => {
    onChange([
      ...pages,
      {
        id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        photos: [],
      },
    ]);
  };

  const handleDeletePage = (pageId: string) => {
    onChange(pages.filter((p) => p.id !== pageId));
  };

  const handleUpdateCaption = (pageId: string, photoId: string, caption: string) => {
    onChange(
      pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              photos: p.photos.map((ph) => (ph.id === photoId ? { ...ph, caption } : ph)),
            }
          : p
      )
    );
  };

  const handleDeletePhoto = (pageId: string, photoId: string) => {
    onChange(
      pages
        .map((p) =>
          p.id === pageId ? { ...p, photos: p.photos.filter((ph) => ph.id !== photoId) } : p
        )
        .filter((p) => p.photos.length > 0 || pages.length > 1)
    );
  };

  const handleSaveAnnotatedPhoto = async (annotatedDataUrl: string) => {
    if (!editingPhoto) return;
    setSavingMarkup(true);
    try {
      let finalUrl = annotatedDataUrl;
      if (useServerUpload) {
        const file = await dataUrlToFile(annotatedDataUrl, `annotated-${Date.now()}.jpg`);
        const uploadedUrl = await uploadSingleFile(file);
        if (!uploadedUrl) return;
        finalUrl = uploadedUrl;
      }
      onChange(
        pages.map((p) =>
          p.id === editingPhoto.pageId
            ? {
                ...p,
                photos: p.photos.map((ph) =>
                  ph.id === editingPhoto.photo.id ? { ...ph, url: finalUrl } : ph
                ),
              }
            : p
        )
      );
      setEditingPhoto(null);
    } catch (err) {
      console.error('Save annotated photo failed:', err);
      alert('ไม่สามารถบันทึกรูปภาพที่วาดได้');
    } finally {
      setSavingMarkup(false);
    }
  };

  const movePhoto = (
    photoId: string,
    fromPageId: string,
    toPageId: string,
    targetPhotoId?: string
  ) => {
    if (fromPageId === toPageId && photoId === targetPhotoId) return;
    let movedItem: SitePhotoItem | null = null;

    const withoutSource = pages.map((p) => {
      if (p.id !== fromPageId) return p;
      const found = p.photos.find((ph) => ph.id === photoId);
      if (found) movedItem = found;
      return { ...p, photos: p.photos.filter((ph) => ph.id !== photoId) };
    });

    if (!movedItem) return;

    const updated = withoutSource.map((p) => {
      if (p.id !== toPageId) return p;
      const nextPhotos = [...p.photos];
      if (targetPhotoId) {
        const idx = nextPhotos.findIndex((ph) => ph.id === targetPhotoId);
        if (idx !== -1) {
          nextPhotos.splice(idx, 0, movedItem!);
        } else {
          nextPhotos.push(movedItem!);
        }
      } else {
        nextPhotos.push(movedItem!);
      }
      return { ...p, photos: nextPhotos };
    });

    onChange(updated);
  };

  return (
    <div className="pt-4 border-t border-slate-100">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={uploading}
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Header matching exact real BOQ section style */}
      <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-blue-600" />
          รูปภาพประกอบหน้างาน / อุปกรณ์ (แนบได้หลายรูป • จัดหน้าและวาดชี้จุดได้)
        </span>
        {totalPhotos > 0 && (
          <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
            แนบแล้ว {totalPhotos} รูป • {pages.filter((p) => p.photos.length > 0).length} หน้า
          </span>
        )}
      </h4>

      {/* Top Controls matching exact real BOQ button styling */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              pageUploadTargetRef.current = null;
              fileInputRef.current?.click();
            }}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {uploading ? 'กำลังอัปโหลด...' : '+ เลือกรูปภาพจากเครื่อง (เลือกได้หลายรูป)'}
            </span>
          </button>

          {totalPhotos > 0 && (
            <>
              <button
                type="button"
                onClick={handleAddEmptyPage}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>เพิ่มหน้ากระดาษ</span>
              </button>

              <button
                type="button"
                onClick={() => onChange([])}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ลบรูปทั้งหมด</span>
              </button>
            </>
          )}

          {totalPhotos === 0 && (
            <span className="text-[11px] text-slate-400">
              รองรับไฟล์ JPG, PNG, WebP แนบได้หลายรูปพร้อมกัน (ขนาดไฟล์ละไม่เกิน {MAX_UPLOAD_MB} MB • ย่อขนาดอัตโนมัติ) เพื่อแสดงในใบเสนอราคาและเอกสารแนบ
            </span>
          )}
        </div>

        {/* Optional Quick Auto-Split when there are photos */}
        {totalPhotos > 0 && (
          <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
            <LayoutGrid className="w-3 h-3 text-slate-400" />
            <span className="text-[11px] font-medium text-slate-500 mr-1">จัดอัตโนมัติหน้าละ:</span>
            {AUTO_SPLIT_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleAutoDistribute(n)}
                className="px-1.5 py-0.5 rounded bg-white hover:bg-blue-600 hover:text-white text-slate-700 text-[11px] font-semibold border border-slate-200 transition"
              >
                {n}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Page Frames Grid */}
      {pages.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span>• ลากรูปข้ามกรอบหน้าเพื่อย้ายหน้าหรือสลับตำแหน่งได้อิสระ</span>
            <span>• คลิกใต้รูปเพื่อพิมพ์คำอธิบาย</span>
            <span>• กดปุ่ม &quot;วาด&quot; เพื่อชี้ลูกศร / วงกลม / เขียนลงบนรูป</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {pages.map((page, pIdx) => {
              const isOverThisPage = hoverPageId === page.id && dragState !== null;

              return (
                <div
                  key={page.id}
                  onDragOver={(e) => {
                    if (!dragState) return;
                    e.preventDefault();
                    if (hoverPageId !== page.id) setHoverPageId(page.id);
                  }}
                  onDragLeave={() => {
                    if (hoverPageId === page.id) setHoverPageId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragState) {
                      movePhoto(dragState.photoId, dragState.fromPageId, page.id);
                    }
                    setDragState(null);
                    setHoverPageId(null);
                    setHoverPhotoId(null);
                  }}
                  className={`rounded-xl border transition flex flex-col bg-slate-50 p-2.5 ${
                    isOverThisPage
                      ? 'border-blue-500 ring-2 ring-blue-200 bg-blue-50/40'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Page Card Header */}
                  <div className="flex items-center justify-between mb-2 px-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white text-[10px] font-bold">
                        หน้าแนบ {pIdx + 1}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        ({page.photos.length} รูป)
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          pageUploadTargetRef.current = page.id;
                          fileInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-white hover:bg-blue-50 text-blue-600 border border-slate-200 text-[10px] font-semibold transition"
                        title="เพิ่มรูปลงหน้านี้"
                      >
                        <Plus className="w-3 h-3" />
                        เพิ่มรูป
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePage(page.id)}
                        title="ลบหน้านี้"
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Simulated A4 White Sheet Area */}
                  <div className="bg-white rounded-lg border border-slate-200 p-2 flex-1 flex flex-col min-h-[240px]">
                    {page.photos.length === 0 ? (
                      <div className="flex-1 border border-dashed border-slate-200 rounded-md flex flex-col items-center justify-center p-4 text-center text-slate-400 gap-1.5">
                        <span className="text-[11px]">ลากรูปมาวางที่หน้านี้ได้เลย</span>
                        <button
                          type="button"
                          onClick={() => {
                            pageUploadTargetRef.current = page.id;
                            fileInputRef.current?.click();
                          }}
                          className="text-[11px] font-semibold text-blue-600 hover:underline"
                        >
                          + เลือกรูปใส่หน้านี้
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`grid gap-2 flex-1 content-start ${getAutoGridColsClass(
                          page.photos.length
                        )}`}
                      >
                        {page.photos.map((photo, idx) => {
                          const globalNum = photoNumberMap.get(photo.id) || idx + 1;
                          const isBeingDragged = dragState?.photoId === photo.id;
                          const isDropOnPhoto =
                            hoverPhotoId === photo.id &&
                            dragState &&
                            dragState.photoId !== photo.id;
                          const isSpanFull = page.photos.length === 3 && idx === 0;

                          return (
                            <div
                              key={photo.id}
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDragState({ photoId: photo.id, fromPageId: page.id });
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', photo.id);
                              }}
                              onDragEnd={() => {
                                setDragState(null);
                                setHoverPageId(null);
                                setHoverPhotoId(null);
                              }}
                              onDragOver={(e) => {
                                if (!dragState) return;
                                e.preventDefault();
                                e.stopPropagation();
                                setHoverPageId(page.id);
                                setHoverPhotoId(photo.id);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                if (dragState) {
                                  movePhoto(
                                    dragState.photoId,
                                    dragState.fromPageId,
                                    page.id,
                                    photo.id
                                  );
                                }
                                setDragState(null);
                                setHoverPageId(null);
                                setHoverPhotoId(null);
                              }}
                              className={`group rounded-lg border bg-slate-50 p-1.5 flex flex-col transition cursor-grab active:cursor-grabbing ${
                                isSpanFull ? 'col-span-2' : ''
                              } ${isBeingDragged ? 'opacity-40 scale-95' : ''} ${
                                isDropOnPhoto
                                  ? 'border-blue-500 ring-2 ring-blue-300'
                                  : 'border-slate-200 hover:border-blue-300'
                              }`}
                            >
                              {/* Image Thumbnail */}
                              <div
                                className={`relative w-full rounded overflow-hidden bg-white border border-slate-200 flex items-center justify-center ${
                                  page.photos.length === 1
                                    ? 'h-48'
                                    : page.photos.length === 2
                                      ? 'h-28'
                                      : 'h-24'
                                }`}
                              >
                                <img
                                  src={photo.url}
                                  alt={photo.caption || `รูปที่ ${globalNum}`}
                                  className="w-full h-full object-contain pointer-events-none select-none"
                                />

                                <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/65 text-white text-[10px] font-bold flex items-center gap-0.5">
                                  <GripVertical className="w-2.5 h-2.5" />
                                  <span>{globalNum}</span>
                                </div>

                                <div className="absolute top-1 right-1 flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingPhoto({
                                        pageId: page.id,
                                        photo,
                                        label: `วาดบนรูปที่ ${globalNum}${
                                          photo.caption ? ` — ${photo.caption}` : ''
                                        }`,
                                      });
                                    }}
                                    title="วาด / ชี้ลูกศร / วงกลมลงบนรูป"
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold shadow-xs transition"
                                  >
                                    <Pencil className="w-2.5 h-2.5" />
                                    วาด
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeletePhoto(page.id, photo.id);
                                    }}
                                    title="ลบรูปนี้"
                                    className="p-0.5 rounded bg-white/90 hover:bg-rose-600 text-slate-500 hover:text-white border border-slate-200 transition"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              {/* Click-to-type Caption right below photo */}
                              <input
                                type="text"
                                value={photo.caption}
                                onMouseDown={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  handleUpdateCaption(page.id, photo.id, e.target.value)
                                }
                                placeholder={`รูปที่ ${globalNum} (คลิกพิมพ์คำอธิบาย...)`}
                                className="mt-1.5 w-full px-1 py-0.5 bg-transparent text-[11px] font-medium text-slate-700 placeholder:text-slate-400 outline-none focus:bg-white focus:rounded focus:ring-1 focus:ring-blue-400 transition"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Photo Drawing / Markup Modal */}
      {editingPhoto && (
        <PhotoMarkupModal
          imageUrl={editingPhoto.photo.url}
          title={savingMarkup ? 'กำลังบันทึกรูปภาพ...' : editingPhoto.label}
          onClose={() => !savingMarkup && setEditingPhoto(null)}
          onSave={handleSaveAnnotatedPhoto}
        />
      )}
    </div>
  );
}
