'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  MoveUpRight,
  Square,
  Circle,
  Type,
  Undo2,
  Trash2,
  X,
  Check,
} from 'lucide-react';

type ToolType = 'pen' | 'arrow' | 'rect' | 'circle' | 'text';

interface DrawAction {
  tool: ToolType;
  color: string;
  width: number;
  points?: { x: number; y: number }[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  text?: string;
}

interface PhotoMarkupModalProps {
  imageUrl: string;
  title?: string;
  onClose: () => void;
  onSave: (annotatedDataUrl: string) => void;
}

const COLORS = [
  { hex: '#ef4444', label: 'แดง' },
  { hex: '#facc15', label: 'เหลือง' },
  { hex: '#2563eb', label: 'น้ำเงิน' },
  { hex: '#16a34a', label: 'เขียว' },
  { hex: '#ffffff', label: 'ขาว' },
  { hex: '#0f172a', label: 'ดำ' },
];

const WIDTHS = [
  { val: 3, label: 'เล็ก' },
  { val: 6, label: 'กลาง' },
  { val: 11, label: 'ใหญ่' },
];

function drawArrow(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  lineWidth: number
) {
  const headLen = Math.max(16, lineWidth * 4);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const angle = Math.atan2(dy, dx);

  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - headLen * Math.cos(angle - Math.PI / 6),
    to.y - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    to.x - headLen * Math.cos(angle + Math.PI / 6),
    to.y - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
}

function renderAction(ctx: CanvasRenderingContext2D, action: DrawAction) {
  ctx.save();
  ctx.strokeStyle = action.color;
  ctx.fillStyle = action.color;
  ctx.lineWidth = action.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (action.tool === 'pen' && action.points && action.points.length > 0) {
    ctx.beginPath();
    ctx.moveTo(action.points[0].x, action.points[0].y);
    for (let i = 1; i < action.points.length; i++) {
      ctx.lineTo(action.points[i].x, action.points[i].y);
    }
    ctx.stroke();
  } else if (action.tool === 'arrow' && action.start && action.end) {
    drawArrow(ctx, action.start, action.end, action.width);
  } else if (action.tool === 'rect' && action.start && action.end) {
    ctx.strokeRect(
      action.start.x,
      action.start.y,
      action.end.x - action.start.x,
      action.end.y - action.start.y
    );
  } else if (action.tool === 'circle' && action.start && action.end) {
    const cx = (action.start.x + action.end.x) / 2;
    const cy = (action.start.y + action.end.y) / 2;
    const rx = Math.abs(action.end.x - action.start.x) / 2;
    const ry = Math.abs(action.end.y - action.start.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (action.tool === 'text' && action.start && action.text) {
    const fontSize = Math.max(20, action.width * 5);
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textBaseline = 'top';
    // Subtle contrast halo so text is readable on any photo
    ctx.lineWidth = Math.max(3, fontSize * 0.14);
    ctx.strokeStyle = action.color === '#ffffff' || action.color === '#facc15' ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.9)';
    ctx.strokeText(action.text, action.start.x, action.start.y);
    ctx.fillStyle = action.color;
    ctx.fillText(action.text, action.start.x, action.start.y);
  }
  ctx.restore();
}

export function PhotoMarkupModal({
  imageUrl,
  title = 'วาด / ทำเครื่องหมายบนรูปภาพ',
  onClose,
  onSave,
}: PhotoMarkupModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<ToolType>('arrow');
  const [color, setColor] = useState<string>('#ef4444');
  const [strokeWidth, setStrokeWidth] = useState<number>(6);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [currentAction, setCurrentAction] = useState<DrawAction | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Text placement popup state
  const [pendingTextPos, setPendingTextPos] = useState<{
    canvasX: number;
    canvasY: number;
  } | null>(null);
  const [textDraft, setTextDraft] = useState('');

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (canvas) {
        const maxDim = 1400;
        let w = img.naturalWidth || 900;
        let h = img.naturalHeight || 650;
        if (w > maxDim || h > maxDim) {
          const scale = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        canvas.width = w;
        canvas.height = h;
      }
      setImgLoaded(true);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  // Redraw base image + all actions + active draft stroke
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const act of actions) {
      renderAction(ctx, act);
    }
    if (currentAction) {
      renderAction(ctx, currentAction);
    }
  }, [imgLoaded, actions, currentAction]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgLoaded) return;
    const pt = getCanvasPoint(e);

    if (tool === 'text') {
      setPendingTextPos({ canvasX: pt.x, canvasY: pt.y });
      setTextDraft('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'pen') {
      setCurrentAction({ tool: 'pen', color, width: strokeWidth, points: [pt] });
    } else {
      setCurrentAction({ tool, color, width: strokeWidth, start: pt, end: pt });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentAction) return;
    const pt = getCanvasPoint(e);
    if (currentAction.tool === 'pen') {
      setCurrentAction({
        ...currentAction,
        points: [...(currentAction.points || []), pt],
      });
    } else {
      setCurrentAction({ ...currentAction, end: pt });
    }
  };

  const handlePointerUp = () => {
    if (!currentAction) return;
    setActions((prev) => [...prev, currentAction]);
    setCurrentAction(null);
  };

  const confirmPendingText = () => {
    if (pendingTextPos && textDraft.trim()) {
      setActions((prev) => [
        ...prev,
        {
          tool: 'text',
          color,
          width: strokeWidth,
          start: { x: pendingTextPos.canvasX, y: pendingTextPos.canvasY },
          text: textDraft.trim(),
        },
      ]);
    }
    setPendingTextPos(null);
    setTextDraft('');
  };

  const handleSaveImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    onSave(dataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="text-[11px] text-slate-500">
                เลือกเครื่องมือด้านล่างแล้วลากวาด วงกลม ชี้ลูกศร หรือพิมพ์ข้อความลงบนรูปได้เลย
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="px-4 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
          {/* Tools */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'arrow' as ToolType, icon: MoveUpRight, label: 'ลูกศร' },
              { id: 'pen' as ToolType, icon: Pencil, label: 'ปากกา' },
              { id: 'circle' as ToolType, icon: Circle, label: 'วงกลม' },
              { id: 'rect' as ToolType, icon: Square, label: 'กรอบ' },
              { id: 'text' as ToolType, icon: Type, label: 'ข้อความ' },
            ].map((item) => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Colors & Widths */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setColor(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    color === c.hex
                      ? 'border-blue-600 scale-110 ring-2 ring-blue-200'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                />
              ))}
            </div>

            <div className="h-5 w-px bg-slate-200" />

            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
              {WIDTHS.map((w) => (
                <button
                  key={w.val}
                  type="button"
                  onClick={() => setStrokeWidth(w.val)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                    strokeWidth === w.val
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-slate-200" />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActions((prev) => prev.slice(0, -1))}
                disabled={actions.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium disabled:opacity-40 transition"
              >
                <Undo2 className="w-3.5 h-3.5" />
                ย้อนกลับ
              </button>
              <button
                type="button"
                onClick={() => setActions([])}
                disabled={actions.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium disabled:opacity-40 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ล้างเส้น
              </button>
            </div>
          </div>
        </div>

        {/* Canvas Workspace */}
        <div className="flex-1 bg-slate-800/95 overflow-auto flex items-center justify-center p-4 relative">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="max-w-full max-h-[62vh] object-contain rounded-lg shadow-2xl bg-white touch-none cursor-crosshair"
          />

          {/* Inline Text Input Modal when using Text Tool */}
          {pendingTextPos && (
            <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl border border-slate-200 p-4 w-full max-w-sm space-y-3">
                <div className="text-xs font-bold text-slate-800">พิมพ์ข้อความลงบนรูป</div>
                <input
                  type="text"
                  autoFocus
                  value={textDraft}
                  onChange={(e) => setTextDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmPendingText();
                    if (e.key === 'Escape') setPendingTextPos(null);
                  }}
                  placeholder="เช่น จุดติดตั้งท่อ, แก้ไขตรงนี้..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingTextPos(null)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={confirmPendingText}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    วางข้อความ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {actions.length > 0
              ? `วาดไปแล้ว ${actions.length} รายการ — กด "บันทึกรูปนี้" เพื่อนำไปแสดงในใบ BOQ และ PDF`
              : 'ยังไม่ได้วาดเพิ่มเติม'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSaveImage}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
            >
              <Check className="w-4 h-4" />
              บันทึกรูปนี้
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
