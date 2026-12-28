'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, PaintBucket, Baseline, RotateCcw } from 'lucide-react';
import { EXCEL_STANDARD_COLORS, EXCEL_THEME_COLORS } from '@/lib/cellStyles';

interface ExcelColorPickerProps {
  mode: 'fill' | 'font';
  activeColor: string;
  onSelectColor: (color: string | null) => void;
  openUpward?: boolean;
}

export function ExcelColorPicker({
  mode,
  activeColor,
  onSelectColor,
  openUpward = false,
}: ExcelColorPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const isFill = mode === 'fill';
  const label = isFill ? 'สีพื้นหลัง / ไฮไลต์ (Fill Color)' : 'สีตัวอักษร (Font Color)';
  const resetLabel = isFill ? 'ไม่มีสี (ล้างไฮไลต์)' : 'อัตโนมัติ (สีปกติ)';

  const handlePick = (hex: string | null) => {
    onSelectColor(hex);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      {/* Split Button: Left = Quick Apply last color, Right = Open Palette */}
      <div className="inline-flex items-stretch rounded border border-slate-300 bg-white shadow-2xs overflow-hidden">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onSelectColor(activeColor)}
          title={`${label} — คลิกเพื่อใช้สีล่าสุด`}
          className="px-2 py-1 hover:bg-slate-100 flex flex-col items-center justify-center transition"
        >
          {isFill ? (
            <PaintBucket className="w-3.5 h-3.5 text-slate-700" />
          ) : (
            <Baseline className="w-3.5 h-3.5 text-slate-800" />
          )}
          <span
            className="w-4 h-1 rounded-xs mt-0.5 border border-slate-300/80"
            style={{ backgroundColor: activeColor }}
          />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((prev) => !prev)}
          title={`เลือก${label}`}
          className="px-1 hover:bg-slate-100 border-l border-slate-200 flex items-center justify-center text-slate-600 transition"
        >
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* Excel-style Color Palette Popover */}
      {open && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className={`absolute left-0 sm:left-auto sm:right-0 z-50 w-60 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl border border-slate-300 shadow-2xl p-2.5 text-xs text-slate-700 ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {/* Reset / Automatic button */}
          <button
            type="button"
            onClick={() => handlePick(null)}
            className="w-full mb-2 px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center gap-2 text-[11px] font-semibold text-slate-700 transition"
          >
            <span
              className={`w-4 h-4 rounded-xs border border-slate-300 flex items-center justify-center shrink-0 ${
                isFill ? 'bg-white' : 'bg-slate-900 text-white'
              }`}
            >
              {isFill ? <RotateCcw className="w-2.5 h-2.5 text-slate-400" /> : 'A'}
            </span>
            <span>{resetLabel}</span>
          </button>

          {/* Theme Colors */}
          <div className="text-[10px] font-bold text-slate-500 mb-1">สีของธีม</div>
          <div className="space-y-0.5 mb-2.5">
            {EXCEL_THEME_COLORS.map((rowColors, rIdx) => (
              <div key={rIdx} className={`grid grid-cols-10 gap-0.5 ${rIdx === 0 ? 'mb-1.5' : ''}`}>
                {rowColors.map((hex) => (
                  <button
                    key={`${rIdx}-${hex}`}
                    type="button"
                    onClick={() => handlePick(hex)}
                    title={hex}
                    style={{ backgroundColor: hex }}
                    className={`w-5 h-4 rounded-[2px] border transition-transform hover:scale-110 hover:z-10 ${
                      activeColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-blue-600 ring-1 ring-blue-500'
                        : 'border-slate-300/80'
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Standard Colors */}
          <div className="text-[10px] font-bold text-slate-500 mb-1">สีมาตรฐาน</div>
          <div className="grid grid-cols-10 gap-0.5 mb-2.5">
            {EXCEL_STANDARD_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => handlePick(hex)}
                title={hex}
                style={{ backgroundColor: hex }}
                className={`w-5 h-4 rounded-[2px] border transition-transform hover:scale-110 hover:z-10 ${
                  activeColor.toLowerCase() === hex.toLowerCase()
                    ? 'border-blue-600 ring-1 ring-blue-500'
                    : 'border-slate-300/80'
                }`}
              />
            ))}
          </div>

          {/* Custom Color Picker */}
          <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => customInputRef.current?.click()}
              className="w-full px-2 py-1 rounded-md hover:bg-slate-100 text-[11px] font-medium text-slate-700 flex items-center gap-2 transition"
            >
              <span
                className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                style={{
                  background:
                    'conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)',
                }}
              />
              <span>สีเพิ่มเติม...</span>
            </button>
            <input
              ref={customInputRef}
              type="color"
              value={activeColor}
              onChange={(e) => handlePick(e.target.value)}
              className="sr-only"
            />
          </div>
        </div>
      )}
    </div>
  );
}
