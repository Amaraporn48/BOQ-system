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
  id: string;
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

function makeActionId(): string {
  return `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function getTextFontSize(width: number): number {
  return Math.max(22, width * 5);
}

function measureTextBox(
  ctx: CanvasRenderingContext2D,
  action: DrawAction
): { x: number; y: number; w: number; h: number } | null {
  if (action.tool !== 'text' || !action.start || !action.text) return null;
  const fontSize = getTextFontSize(action.width);
  ctx.save();
  ctx.font = `bold ${fontSize}px sans-serif`;
  const lines = action.text.split('\n');
  let maxW = 0;
  for (const line of lines) {
    maxW = Math.max(maxW, ctx.measureText(line).width);
  }
  ctx.restore();
  const lineHeight = fontSize * 1.25;
  const padX = 10;
  const padY = 6;
  return {
    x: action.start.x - padX,
    y: action.start.y - padY,
    w: Math.max(40, maxW) + padX * 2,
    h: lines.length * lineHeight + padY * 2,
  };
}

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

function renderAction(
  ctx: CanvasRenderingContext2D,
  action: DrawAction,
  isSelected = false
) {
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
    const fontSize = getTextFontSize(action.width);
    const lineHeight = fontSize * 1.25;
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textBaseline = 'top';
    const lines = action.text.split('\n');
    const haloColor =
      action.color === '#ffffff' || action.color === '#facc15'
        ? 'rgba(15,23,42,0.85)'
        : 'rgba(255,255,255,0.92)';

    lines.forEach((line, idx) => {
      const y = action.start!.y + idx * lineHeight;
      ctx.lineWidth = Math.max(3, fontSize * 0.14);
      ctx.strokeStyle = haloColor;
      ctx.strokeText(line, action.start!.x, y);
      ctx.fillStyle = action.color;
      ctx.fillText(line, action.start!.x, y);
    });

    if (isSelected) {
      const box = measureTextBox(ctx, action);
      if (box) {
        ctx.save();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.setLineDash([]);
        // Corner handles for clear visual cue that the text box is draggable
        ctx.fillStyle = '#2563eb';
        const r = 4;
        const corners = [
          [box.x, box.y],
          [box.x + box.w, box.y],
          [box.x, box.y + box.h],
          [box.x + box.w, box.y + box.h],
        ];
        for (const [cx, cy] of corners) {
          ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        }
        ctx.restore();
      }
    }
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

  // Selected & draggable text box state
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [hoveringText, setHoveringText] = useState(false);
  const dragTextRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);

  // Text placement / editing popup state
  const [pendingTextModal, setPendingTextModal] = useState<{
    editId?: string;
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

  // Helper to redraw canvas cleanly (optionally hiding selection frame when saving)
  const redrawCanvas = (hideSelection = false) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const act of actions) {
      const isSelected = !hideSelection && act.tool === 'text' && act.id === selectedTextId;
      renderAction(ctx, act, isSelected);
    }
    if (currentAction) {
      renderAction(ctx, currentAction, false);
    }
  };

  useEffect(() => {
    redrawCanvas(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgLoaded, actions, currentAction, selectedTextId]);

  // Allow Delete / Backspace to delete selected text box when not typing in an input
  useEffect(() => {
    if (!selectedTextId || pendingTextModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setActions((prev) => prev.filter((a) => a.id !== selectedTextId));
        setSelectedTextId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTextId, pendingTextModal]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const findTextActionAt = (pt: { x: number; y: number }): DrawAction | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // Iterate top-most first
    for (let i = actions.length - 1; i >= 0; i--) {
      const act = actions[i];
      if (act.tool !== 'text') continue;
      const box = measureTextBox(ctx, act);
      if (box && pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y && pt.y <= box.y + box.h) {
        return act;
      }
    }
    return null;
  };

  const handleSelectColor = (hex: string) => {
    setColor(hex);
    if (selectedTextId) {
      setActions((prev) =>
        prev.map((a) => (a.id === selectedTextId ? { ...a, color: hex } : a))
      );
    }
  };

  const handleSelectWidth = (val: number) => {
    setStrokeWidth(val);
    if (selectedTextId) {
      setActions((prev) =>
        prev.map((a) => (a.id === selectedTextId ? { ...a, width: val } : a))
      );
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgLoaded) return;
    const pt = getCanvasPoint(e);

    // Clicking an existing text box lets you select & drag it smoothly!
    const hitText = findTextActionAt(pt);
    if (hitText && (tool === 'text' || hitText.id === selectedTextId)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setSelectedTextId(hitText.id);
      setColor(hitText.color);
      setStrokeWidth(hitText.width);
      dragTextRef.current = {
        id: hitText.id,
        offsetX: pt.x - (hitText.start?.x || 0),
        offsetY: pt.y - (hitText.start?.y || 0),
        moved: false,
      };
      return;
    }

    if (tool === 'text') {
      // If a text box was selected and user clicks empty space, deselect first or place new text
      setPendingTextModal({ canvasX: pt.x, canvasY: pt.y });
      setTextDraft('');
      return;
    }

    setSelectedTextId(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'pen') {
      setCurrentAction({ id: makeActionId(), tool: 'pen', color, width: strokeWidth, points: [pt] });
    } else {
      setCurrentAction({ id: makeActionId(), tool, color, width: strokeWidth, start: pt, end: pt });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);

    if (dragTextRef.current) {
      const { id, offsetX, offsetY } = dragTextRef.current;
      dragTextRef.current.moved = true;
      const nextX = pt.x - offsetX;
      const nextY = pt.y - offsetY;
      setActions((prev) =>
        prev.map((a) => (a.id === id ? { ...a, start: { x: nextX, y: nextY } } : a))
      );
      return;
    }

    if (currentAction) {
      if (currentAction.tool === 'pen') {
        setCurrentAction({
          ...currentAction,
          points: [...(currentAction.points || []), pt],
        });
      } else {
        setCurrentAction({ ...currentAction, end: pt });
      }
      return;
    }

    // Show move cursor when hovering over any draggable text box
    if (tool === 'text' || selectedTextId) {
      const hit = findTextActionAt(pt);
      setHoveringText(Boolean(hit && (tool === 'text' || hit.id === selectedTextId)));
    } else if (hoveringText) {
      setHoveringText(false);
    }
  };

  const handlePointerUp = () => {
    if (dragTextRef.current) {
      dragTextRef.current = null;
      return;
    }
    if (!currentAction) return;
    setActions((prev) => [...prev, currentAction]);
    setCurrentAction(null);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imgLoaded) return;
    const pt = getCanvasPoint(e);
    const hitText = findTextActionAt(pt);
    if (hitText && hitText.start) {
      setSelectedTextId(hitText.id);
      setPendingTextModal({
        editId: hitText.id,
        canvasX: hitText.start.x,
        canvasY: hitText.start.y,
      });
      setTextDraft(hitText.text || '');
    }
  };

  const confirmPendingText = () => {
    if (pendingTextModal) {
      const cleaned = textDraft.trim();
      if (pendingTextModal.editId) {
        if (cleaned) {
          setActions((prev) =>
            prev.map((a) => (a.id === pendingTextModal.editId ? { ...a, text: cleaned } : a))
          );
          setSelectedTextId(pendingTextModal.editId);
        } else {
          setActions((prev) => prev.filter((a) => a.id !== pendingTextModal.editId));
          setSelectedTextId(null);
        }
      } else if (cleaned) {
        const newId = makeActionId();
        setActions((prev) => [
          ...prev,
          {
            id: newId,
            tool: 'text',
            color,
            width: strokeWidth,
            start: { x: pendingTextModal.canvasX, y: pendingTextModal.canvasY },
            text: cleaned,
          },
        ]);
        // Keep newly placed text selected so user can immediately drag it to adjust position!
        setSelectedTextId(newId);
      }
    }
    setPendingTextModal(null);
    setTextDraft('');
  };

  const handleSaveImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Redraw without blue dashed selection border before exporting!
    redrawCanvas(true);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    onSave(dataUrl);
  };

  const selectedTextAction = selectedTextId
    ? actions.find((a) => a.id === selectedTextId && a.tool === 'text')
    : null;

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
                วาด วงกลม ชี้ลูกศร หรือพิมพ์ข้อความแล้ว <strong>จับลากย้ายตำแหน่งกล่องข้อความ</strong> ได้อิสระ (ดับเบิลคลิกข้อความเพื่อแก้คำ)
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
                  onClick={() => {
                    setTool(item.id);
                    if (item.id !== 'text') setSelectedTextId(null);
                  }}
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
                  onClick={() => handleSelectColor(c.hex)}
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
                  onClick={() => handleSelectWidth(w.val)}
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
              {selectedTextAction && (
                <button
                  type="button"
                  onClick={() => {
                    setActions((prev) => prev.filter((a) => a.id !== selectedTextAction.id));
                    setSelectedTextId(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  ลบข้อความที่เลือก
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActions((prev) => prev.slice(0, -1));
                  setSelectedTextId(null);
                }}
                disabled={actions.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium disabled:opacity-40 transition"
              >
                <Undo2 className="w-3.5 h-3.5" />
                ย้อนกลับ
              </button>
              <button
                type="button"
                onClick={() => {
                  setActions([]);
                  setSelectedTextId(null);
                }}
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
            onDoubleClick={handleDoubleClick}
            className={`max-w-full max-h-[62vh] object-contain rounded-lg shadow-2xl bg-white touch-none ${
              hoveringText ? 'cursor-move' : 'cursor-crosshair'
            }`}
          />

          {/* Inline Text Input Modal when adding/editing Text */}
          {pendingTextModal && (
            <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-2xl border border-slate-200 p-4 w-full max-w-sm space-y-3">
                <div className="text-xs font-bold text-slate-800">
                  {pendingTextModal.editId ? 'แก้ไขข้อความบนรูป' : 'พิมพ์ข้อความลงบนรูป'}
                </div>
                <input
                  type="text"
                  autoFocus
                  value={textDraft}
                  onChange={(e) => setTextDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmPendingText();
                    if (e.key === 'Escape') setPendingTextModal(null);
                  }}
                  placeholder="เช่น จุดติดตั้งท่อ, แก้ไขตรงนี้..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="text-[11px] text-slate-400">
                  * หลังวางข้อความแล้ว สามารถลากขยับตำแหน่ง เปลี่ยนสี/ขนาด หรือดับเบิลคลิกแก้ไขได้
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingTextModal(null)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={confirmPendingText}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    {pendingTextModal.editId ? 'บันทึกข้อความ' : 'วางข้อความ'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {selectedTextAction
              ? 'กำลังเลือกกล่องข้อความ — ลากเพื่อย้ายตำแหน่ง, กดสี/ขนาดเพื่อปรับ, หรือดับเบิลคลิกเพื่อแก้ข้อความ'
              : actions.length > 0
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
