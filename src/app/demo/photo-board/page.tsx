'use client';

import React, { useState } from 'react';
import { Eye, LayoutGrid, Printer } from 'lucide-react';
import { PhotoPageBoard, PhotoBoardPage, getAutoGridColsClass } from '@/components/PhotoPageBoard';

function makeSampleSitePhoto(title: string, subtitle: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
    <rect width="900" height="600" fill="#f8fafc"/>
    <rect x="24" y="24" width="852" height="552" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
    <rect x="24" y="24" width="852" height="72" rx="16" fill="${accent}"/>
    <text x="56" y="70" font-family="sans-serif" font-size="28" font-weight="bold" fill="#ffffff">${title}</text>
    <rect x="64" y="132" width="460" height="320" rx="10" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
    <line x1="64" y1="292" x2="524" y2="292" stroke="#64748b" stroke-width="2" stroke-dasharray="10 6"/>
    <line x1="294" y1="132" x2="294" y2="452" stroke="#64748b" stroke-width="2" stroke-dasharray="10 6"/>
    <circle cx="294" cy="292" r="54" fill="none" stroke="${accent}" stroke-width="4"/>
    <text x="294" y="299" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="bold" fill="#1e293b">AREA / UNIT</text>
    <rect x="556" y="132" width="280" height="146" rx="10" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
    <text x="580" y="176" font-family="sans-serif" font-size="20" font-weight="bold" fill="#0f172a">Technical Water</text>
    <text x="580" y="212" font-family="sans-serif" font-size="18" fill="#475569">${subtitle}</text>
    <rect x="556" y="304" width="280" height="148" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <text x="580" y="352" font-family="sans-serif" font-size="17" fill="#64748b">ตัวอย่างภาพหน้างาน (Demo)</text>
    <text x="580" y="388" font-family="sans-serif" font-size="16" fill="#94a3b8">ลองกดปุ่ม "วาด" เพื่อชี้จุด</text>
    <text x="580" y="416" font-family="sans-serif" font-size="16" fill="#94a3b8">หรืออัปโหลดรูปจริงจากเครื่อง</text>
    <text x="64" y="520" font-family="sans-serif" font-size="18" fill="#64748b">TECHNICAL WATER CO.,LTD — BOQ Site Photo Attachment</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const INITIAL_PAGES: PhotoBoardPage[] = [
  {
    id: 'demo-page-1',
    photos: [
      {
        id: 'demo-ph-1',
        url: makeSampleSitePhoto('จุดที่ 1 — คอยล์ร้อน ชั้น 1 อาคาร A', 'AHU / Condensing Unit', '#1d4ed8'),
        caption: 'รูปที่ 1: ตำแหน่งคอยล์ร้อนเดิมก่อนรื้อถอน',
      },
      {
        id: 'demo-ph-2',
        url: makeSampleSitePhoto('จุดที่ 2 — แนวเดินท่อน้ำยาและฉนวน', 'Piping &amp; Insulation', '#0f766e'),
        caption: 'รูปที่ 2: แนวเดินท่อสารทำความเย็นพร้อมหุ้มฉนวน',
      },
    ],
  },
  {
    id: 'demo-page-2',
    photos: [
      {
        id: 'demo-ph-3',
        url: makeSampleSitePhoto('จุดที่ 3 — ตู้ควบคุมไฟฟ้า Safety Switch', 'Electrical Panel', '#b45309'),
        caption: 'รูปที่ 3: ตำแหน่งติดตั้ง Safety Switch',
      },
      {
        id: 'demo-ph-4',
        url: makeSampleSitePhoto('จุดที่ 4 — พื้นที่ทำงานและ Protection', 'Site Protection', '#4338ca'),
        caption: '',
      },
      {
        id: 'demo-ph-5',
        url: makeSampleSitePhoto('จุดที่ 5 — จุดยึดซัพพอร์ตแขวนคอยล์', 'Support Bracket', '#047857'),
        caption: '',
      },
    ],
  },
];

export default function PhotoBoardDemoPage() {
  const [pages, setPages] = useState<PhotoBoardPage[]>(INITIAL_PAGES);
  const [activeTab, setActiveTab] = useState<'board' | 'preview'>('board');

  const nonEmptyPages = pages.filter((p) => p.photos.length > 0);

  return (
    <div className="min-h-screen bg-[#f4f6f9] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Realistic Page Header (matching /documents/new) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">
                DEMO (ยังไม่ Deploy เว็บจริง)
              </span>
              <span className="text-xs text-slate-500">หน้าหลัก › เอกสาร › สร้างใหม่ › จัดหน้ารูปภาพ</span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 mt-1">
              ตัวอย่างระบบจัดหน้ารูปภาพประกอบ BOQ + วาดชี้จุดบนรูป
            </h1>
          </div>

          <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('board')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'board'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              จัดหน้ารูปภาพ (แก้ไข)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === 'preview'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              ดูหน้ากระดาษ A4 ก่อนพิมพ์ ({nonEmptyPages.length} หน้า)
            </button>
          </div>
        </div>

        {/* Tab 1: Photo Page Board */}
        {activeTab === 'board' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <PhotoPageBoard pages={pages} onChange={setPages} useServerUpload={false} />
          </div>
        )}

        {/* Tab 2: Realistic A4 PDF Preview */}
        {activeTab === 'preview' && (
          <div className="bg-slate-200/80 rounded-2xl border border-slate-300 p-4 sm:p-6 space-y-6">
            <div className="flex items-center justify-between max-w-[210mm] mx-auto">
              <div className="text-xs font-semibold text-slate-700">
                จำลองหน้ากระดาษ A4 ตอนพิมพ์ / Export PDF ({nonEmptyPages.length} หน้า)
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
              >
                <Printer className="w-3.5 h-3.5" />
                ลองกดพิมพ์ / พรีวิว PDF
              </button>
            </div>

            {nonEmptyPages.length === 0 ? (
              <div className="max-w-[210mm] mx-auto bg-white rounded-xl p-12 text-center text-slate-400 text-sm">
                ยังไม่มีรูปภาพสำหรับแสดงในหน้ากระดาษ
              </div>
            ) : (
              nonEmptyPages.map((page, pageIdx) => {
                const count = page.photos.length;
                const imgHeightClass =
                  count === 1
                    ? 'max-h-[205mm]'
                    : count === 2
                      ? 'max-h-[96mm]'
                      : count === 3
                        ? 'max-h-[82mm]'
                        : count === 4
                          ? 'max-h-[92mm]'
                          : 'max-h-[60mm]';

                return (
                  <div
                    key={page.id}
                    className="w-full max-w-[210mm] min-h-[275mm] mx-auto bg-white p-[10mm] shadow-xl border border-slate-300 flex flex-col text-black"
                  >
                    {/* Matching Technical Water A4 Header */}
                    <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2.5 mb-4">
                      <div>
                        <div className="text-sm font-extrabold text-[#1e3a8a]">
                          บริษัท เทคนิคอล วอเตอร์ จำกัด (TECHNICAL WATER CO.,LTD)
                        </div>
                        <div className="text-[10px] text-slate-600">
                          ภาพถ่ายประกอบหน้างาน / อุปกรณ์ — เอกสารแนบ TW-69-387
                        </div>
                      </div>
                      <div className="text-right text-[10px] font-mono text-slate-700">
                        <div>หน้าแนบที่ {pageIdx + 1} / {nonEmptyPages.length}</div>
                        <div className="text-slate-500">({count} รูป)</div>
                      </div>
                    </div>

                    {/* Photos Grid auto-sized to exact photo count in this page */}
                    <div className={`grid gap-4 flex-1 content-start ${getAutoGridColsClass(count)}`}>
                      {page.photos.map((photo, idx) => {
                        const isSpanFull = count === 3 && idx === 0;
                        return (
                          <div
                            key={photo.id}
                            className={`border border-slate-300 rounded-lg p-2 flex flex-col items-center justify-between bg-white ${
                              isSpanFull ? 'col-span-2' : ''
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt={photo.caption || `รูปที่ ${idx + 1}`}
                              className={`w-full object-contain ${imgHeightClass}`}
                            />
                            {photo.caption.trim() && (
                              <div className="mt-2 pt-1.5 border-t border-slate-100 w-full text-center text-[11px] font-semibold text-slate-900">
                                {photo.caption}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
