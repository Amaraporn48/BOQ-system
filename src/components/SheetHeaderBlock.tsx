'use client';

import React, { useRef } from 'react';

/**
 * Document heading typed straight into spreadsheet-style cells.
 * The layout mirrors the two heading boxes of the company quotation form
 * (left: customer / address / job / location / attention, right: number / date / contact / phone)
 * so what the user fills in here is what the printed paper shows.
 */

export type SheetHeaderField =
  | 'customerName'
  | 'customerAddress'
  | 'title'
  | 'workingLocation'
  | 'attnName'
  | 'documentNumber'
  | 'documentDate'
  | 'contactPerson'
  | 'contactPhone';

export type SheetHeaderValues = Record<SheetHeaderField, string>;

interface SheetHeaderBlockProps {
  values: SheetHeaderValues;
  onChange: (field: SheetHeaderField, value: string) => void;
  customers?: { id: string; name: string }[];
  selectedCustomerId?: string;
  onPickCustomer?: (customerId: string) => void;
  documentNumberPlaceholder?: string;
  documentNumberReadOnly?: boolean;
}

interface CellDef {
  field: SheetHeaderField;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date';
  required?: boolean;
  mono?: boolean;
}

const LEFT_CELLS: CellDef[] = [
  { field: 'customerName', label: 'ลูกค้า :', placeholder: 'ชื่อโรงพยาบาล หรือ บริษัทลูกค้า' },
  { field: 'customerAddress', label: 'ที่อยู่ :', placeholder: 'ที่อยู่ / สาขา / ที่ตั้ง' },
  { field: 'title', label: 'ชื่องาน', placeholder: 'เช่น งานซ่อมบำรุงเปลี่ยนวาล์วดับเพลิง ชั้น 2', required: true },
  { field: 'workingLocation', label: 'สถานที่', placeholder: 'เช่น แผนกคลังยา ชั้น 1 อาคาร PA' },
  { field: 'attnName', label: 'เรียน', placeholder: 'เช่น ผู้จัดการฝ่ายวิศวกรรม' },
];

const RIGHT_CELLS: (CellDef | null)[] = [
  { field: 'documentNumber', label: 'QUOTATION NO :', mono: true },
  { field: 'documentDate', label: 'วันที่ / DATE :', type: 'date' },
  { field: 'contactPerson', label: 'CONTACT :', placeholder: 'ผู้ประสานงาน' },
  { field: 'contactPhone', label: 'โทรศัพท์ :', placeholder: 'เช่น 088-287-8259' },
  null, // "หน้า :" row — page number is produced at print time
];

const LABEL_CLASS =
  'px-2.5 py-1.5 bg-[#f3f6f4] text-[11px] font-bold text-slate-700 border-b border-r border-slate-300 flex items-center whitespace-nowrap';
const VALUE_CLASS = 'border-b border-r border-slate-300 bg-white flex items-stretch min-w-0';
const INPUT_CLASS =
  'w-full min-w-0 px-2.5 py-1.5 text-xs text-slate-900 bg-transparent placeholder:text-slate-400 focus:outline-none focus:bg-emerald-50/60 focus:ring-2 focus:ring-inset focus:ring-[#107c41]';

export function SheetHeaderBlock({
  values,
  onChange,
  customers,
  selectedCustomerId,
  onPickCustomer,
  documentNumberPlaceholder,
  documentNumberReadOnly,
}: SheetHeaderBlockProps) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const focusCell = (side: 'L' | 'R', rowIdx: number) => {
    const el = inputRefs.current[`${side}-${rowIdx}`];
    if (el) {
      el.focus();
      if (el.type !== 'date') el.select();
      return true;
    }
    return false;
  };

  // Excel-like movement: Enter / ArrowDown goes one row down in the same column,
  // ArrowUp one row up. Date cells keep the arrow keys for changing the date.
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    side: 'L' | 'R',
    rowIdx: number,
    isDate: boolean
  ) => {
    const goDown = e.key === 'Enter' || (!isDate && e.key === 'ArrowDown');
    const goUp = !isDate && e.key === 'ArrowUp';
    if (!goDown && !goUp) return;
    e.preventDefault();
    if (goDown) {
      if (!focusCell(side, rowIdx + 1) && side === 'L') focusCell('R', 0);
    } else if (!focusCell(side, rowIdx - 1) && side === 'R') {
      focusCell('L', LEFT_CELLS.length - 1);
    }
  };

  const renderInput = (cell: CellDef, side: 'L' | 'R', rowIdx: number) => {
    const isDate = cell.type === 'date';
    const readOnly = cell.field === 'documentNumber' && documentNumberReadOnly;
    return (
      <input
        ref={(el) => {
          inputRefs.current[`${side}-${rowIdx}`] = el;
        }}
        type={isDate ? 'date' : 'text'}
        value={values[cell.field]}
        required={cell.required}
        readOnly={readOnly}
        aria-label={cell.label.replace(' :', '')}
        data-sheet-header-field={cell.field}
        placeholder={
          cell.field === 'documentNumber' ? documentNumberPlaceholder || 'ระบบออกเลขให้' : cell.placeholder
        }
        onChange={(e) => onChange(cell.field, e.target.value)}
        onKeyDown={(e) => handleKeyDown(e, side, rowIdx, isDate)}
        className={`${INPUT_CLASS} ${cell.mono ? 'font-mono font-bold text-blue-900' : ''} ${
          readOnly ? 'bg-slate-50 text-slate-600 cursor-not-allowed' : ''
        }`}
      />
    );
  };

  return (
    <div
      className="grid grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_auto_minmax(180px,260px)] border-t border-l border-slate-300 text-xs"
      data-testid="sheet-header-block"
    >
      {LEFT_CELLS.map((left, rowIdx) => {
        const right = RIGHT_CELLS[rowIdx];
        return (
          <React.Fragment key={left.field}>
            <div className={LABEL_CLASS}>
              {left.label}
              {left.required && <span className="text-rose-500 ml-0.5">*</span>}
            </div>
            <div className={VALUE_CLASS}>
              {renderInput(left, 'L', rowIdx)}
              {left.field === 'customerName' && customers && customers.length > 0 && onPickCustomer && (
                <select
                  value={selectedCustomerId || ''}
                  onChange={(e) => onPickCustomer(e.target.value)}
                  aria-label="เลือกลูกค้าจากรายชื่อ"
                  className="shrink-0 max-w-[11rem] border-l border-slate-300 bg-[#f3f6f4] text-[11px] text-slate-700 px-1.5 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#107c41]"
                >
                  <option value="">เลือกจากรายชื่อ</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {right ? (
              <>
                <div className={LABEL_CLASS}>{right.label}</div>
                <div className={VALUE_CLASS}>{renderInput(right, 'R', rowIdx)}</div>
              </>
            ) : (
              <>
                <div className={LABEL_CLASS}>หน้า :</div>
                <div className={`${VALUE_CLASS} px-2.5 py-1.5 text-slate-400`}>ระบบใส่ให้ตอนพิมพ์</div>
              </>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
