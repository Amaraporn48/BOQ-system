'use client';

import React, { useEffect, useRef, useState } from 'react';
import { parseSitePhotoPages } from '@/lib/photoUtils';
import { flattenBoqCategories, paginateBoqRows, PrintableBoqRow } from '@/lib/boqPagination';
import {
  CELL_STYLE_COL_KEYS,
  getCellInlineStyle,
  hydrateCategoriesWithCellStyles,
} from '@/lib/cellStyles';

interface QuotationPaperProps {
  document: any;
  activeRev: any;
  company?: any;
}

const GREEN_HEADER_STYLE: React.CSSProperties = {
  backgroundColor: '#a9d18e',
  WebkitPrintColorAdjust: 'exact',
  printColorAdjust: 'exact',
};

const BLUE_SUBTOTAL_STYLE: React.CSSProperties = {
  backgroundColor: '#b4c6e7',
  WebkitPrintColorAdjust: 'exact',
  printColorAdjust: 'exact',
};

export default function QuotationPaper({
  document,
  activeRev,
  company: customCompany,
}: QuotationPaperProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState<number | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const updateMetrics = () => {
      const availableW = outer.clientWidth;
      const contentW = inner.scrollWidth || 794;
      const contentH = inner.scrollHeight;
      if (availableW > 0 && contentW > 0) {
        const nextScale = Math.min(1, availableW / contentW);
        setFitScale(nextScale);
      }
      if (contentH > 0) {
        setInnerHeight(contentH);
      }
    };

    updateMetrics();
    const ro = new ResizeObserver(updateMetrics);
    ro.observe(outer);
    ro.observe(inner);
    window.addEventListener('resize', updateMetrics);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateMetrics);
    };
  }, [document, activeRev]);

  if (!document || !activeRev) return null;

  const company = customCompany || {
    companyNameTh: 'บริษัท เทคนิคอล วอเตอร์ จำกัด',
    companyNameEn: 'TECHNICAL WATER CO.,LTD',
    address: 'เลขที่ 301/856 ซอยรามคำแหง 68 ถนนรามคำแหง แขวงหัวหมาก เขตบางกะปิ กรุงเทพ 10240',
    phone: '02-735-3022, 088-287-8259',
    email: 'Technicalwater2015@gmail.com',
  };

  // Flatten categories/items (hydrating per-cell colors from snapshotData when present)
  const hydratedCategories = hydrateCategoriesWithCellStyles(
    activeRev?.categories || [],
    activeRev?.snapshotData
  );
  const { rows: flatRows, totalMaterial, totalLabour, itemsSubtotal } = flattenBoqCategories(
    hydratedCategories
  );

  const subtotal = itemsSubtotal > 0 ? itemsSubtotal : Number(activeRev?.subtotal) || 0;
  const discountAmount = Math.max(0, Number(activeRev?.discountAmount) || 0);
  const afterDiscount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);
  const overheadType = activeRev?.overheadType === 'AMOUNT' ? 'AMOUNT' : 'PERCENT';
  const overheadRate = activeRev?.overheadRate !== undefined ? Math.max(0, Number(activeRev.overheadRate) || 0) : 10.0;
  const overheadAmount =
    overheadType === 'AMOUNT'
      ? Math.round(overheadRate * 100) / 100
      : Math.round(((afterDiscount * overheadRate) / 100) * 100) / 100;
  const baseForTax = Math.round((afterDiscount + overheadAmount) * 100) / 100;
  const vatRate = activeRev?.vatRate !== undefined ? Number(activeRev.vatRate) : 7.0;
  const isVatIncluded = Boolean(activeRev?.isVatIncluded);

  let totalBeforeVat = baseForTax;
  let vatAmount = 0;
  let grandTotal = baseForTax;

  if (itemsSubtotal === 0 && Number(activeRev?.grandTotal) > 0 && subtotal === 0) {
    grandTotal = Number(activeRev.grandTotal);
    totalBeforeVat = grandTotal;
    vatAmount = 0;
  } else if (vatRate <= 0) {
    totalBeforeVat = baseForTax;
    vatAmount = 0;
    grandTotal = baseForTax;
  } else if (isVatIncluded) {
    grandTotal = baseForTax;
    totalBeforeVat = Math.round((grandTotal / (1 + vatRate / 100)) * 100) / 100;
    vatAmount = Math.round((grandTotal - totalBeforeVat) * 100) / 100;
  } else {
    totalBeforeVat = baseForTax;
    vatAmount = Math.round(((totalBeforeVat * vatRate) / 100) * 100) / 100;
    grandTotal = Math.round((totalBeforeVat + vatAmount) * 100) / 100;
  }

  const formattedDocDate = activeRev?.documentDate
    ? new Date(activeRev.documentDate).toLocaleDateString('th-TH')
    : new Date().toLocaleDateString('th-TH');

  // Support both live preview (`sitePhotos`) and saved DB revisions (`sitePhotoUrl`), including v2 paged layouts & captions
  const photoPages = parseSitePhotoPages(activeRev?.sitePhotos ?? activeRev?.sitePhotoUrl);

  const paymentLines = (activeRev?.paymentTerms || '').split('\n').filter(Boolean).length;
  const extraPaymentLines = Math.max(0, paymentLines - 2);

  // Paginate BOQ rows cleanly across A4 pages
  const boqPages = paginateBoqRows(flatRows, {
    extraPaymentLines,
    hasDiscountRow: false,
  });

  const totalPages = boqPages.length + photoPages.length;
  const summaryRowSpan = 5;

  const renderHeaderAndInfo = (pageNumber: number) => (
    <>
      {/* Header & Logo */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="relative w-28 sm:w-32 h-16 shrink-0">
            <img
              src="/tw-logo.png"
              alt="TW Logo"
              className="w-full h-full object-contain object-left"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          <div className="space-y-0.5">
            <h1 className="text-sm sm:text-base font-bold text-blue-900 leading-tight">
              {company.companyNameTh}
            </h1>
            <h2 className="text-xs sm:text-sm font-bold text-blue-900 tracking-wide">
              {company.companyNameEn}
            </h2>
            <p className="text-[9.5px] sm:text-[10px] text-black whitespace-nowrap">
              {company.address}
            </p>
            <p className="text-[9.5px] sm:text-[10px] text-black whitespace-nowrap">
              เบอร์โทร (Tel).{' '}
              {company.phone?.includes(',')
                ? company.phone.split(',')[0].trim()
                : company.phone}{' '}
              , E-mail {company.email}
            </p>
          </div>
        </div>

        {/* Top Right Rounded Box */}
        <div className="border border-black rounded-xl px-4 sm:px-6 py-2 text-center shrink-0">
          <div className="text-xs sm:text-sm font-bold tracking-wide">Quotation</div>
          <div className="text-xs sm:text-sm font-bold">ใบเสนอราคา</div>
        </div>
      </div>

      {/* Info Block (Customer & Document Details) */}
      <div className="border border-black grid grid-cols-12 text-[9.5px] sm:text-[10px] mb-2">
        {/* Left Column: Customer */}
        <div className="col-span-7 p-1.5 space-y-0.5 border-r border-black">
          <div className="flex">
            <span className="font-bold w-14 sm:w-16 shrink-0">ลูกค้า :</span>
            <span className="font-semibold text-black">
              {document.customerName || document.customer?.name || '-'}
            </span>
          </div>
          <div className="flex items-start">
            <span className="font-bold w-14 sm:w-16 shrink-0">ที่อยู่ :</span>
            <span className="text-black">
              {document.customerAddress || document.customer?.address || '-'}
            </span>
          </div>
          <div className="flex items-start">
            <span className="font-bold w-14 sm:w-16 shrink-0">ชื่องาน</span>
            <span className="font-semibold text-black">{document.title}</span>
          </div>
          <div className="flex items-start">
            <span className="font-bold w-14 sm:w-16 shrink-0">สถานที่</span>
            <span className="text-black">
              {document.workingLocation || document.location?.name || '-'}
            </span>
          </div>
          <div className="flex">
            <span className="font-bold w-14 sm:w-16 shrink-0">เรียน</span>
            <span className="font-semibold text-black">
              {activeRev?.attnName || document.attnName || 'ผู้จัดการฝ่ายวิศวกรรม'}
            </span>
          </div>
        </div>

        {/* Right Column: Meta */}
        <div className="col-span-5 p-1.5 sm:p-2 space-y-0.5">
          <div className="flex justify-between">
            <span className="font-bold">QUOTATION NO :</span>
            <span className="font-bold font-mono text-black">{document.documentNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold">วันที่ / DATE :</span>
            <span className="text-black">{formattedDocDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold">CONTACT :</span>
            <span className="text-black truncate">
              {activeRev?.contactPerson || document.contactPerson || 'พิษณุวัชร์ นันทวงศ์การ'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold">โทรศัพท์ :</span>
            <span className="text-black font-mono">
              {activeRev?.contactPhone || document.contactPhone || '088-287-8259'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-bold">หน้า :</span>
            <span className="text-black">
              {totalPages > 1 ? `${pageNumber} / ${totalPages}` : '1'}
            </span>
          </div>
        </div>
      </div>
    </>
  );

  const renderTableHeader = () => (
    <thead>
      <tr
        className="bg-[#a9d18e] text-black font-bold text-center border-b border-black"
        style={GREEN_HEADER_STYLE}
      >
        <th
          rowSpan={2}
          className="border border-black p-1 w-8 sm:w-9 bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Items
        </th>
        <th
          rowSpan={2}
          className="border border-black p-1 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Description
        </th>
        <th
          rowSpan={2}
          className="border border-black p-1 w-9 sm:w-10 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Unit
        </th>
        <th
          rowSpan={2}
          className="border border-black p-1 w-10 sm:w-12 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Quantity
        </th>
        <th
          colSpan={2}
          className="border border-black p-1 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Material Charge
        </th>
        <th
          colSpan={2}
          className="border border-black p-1 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Labour Charge
        </th>
        <th
          rowSpan={2}
          className="border border-black p-1 w-14 sm:w-16 text-center bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Total
        </th>
      </tr>
      <tr
        className="bg-[#a9d18e] text-black font-bold text-center border-b border-black text-[9px] sm:text-[9.5px]"
        style={GREEN_HEADER_STYLE}
      >
        <th
          className="border border-black p-1 w-12 sm:w-14 bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Qty / Price
        </th>
        <th
          className="border border-black p-1 w-12 sm:w-14 bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Amount
        </th>
        <th
          className="border border-black p-1 w-12 sm:w-14 bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Qty/ Price
        </th>
        <th
          className="border border-black p-1 w-12 sm:w-14 bg-[#a9d18e]"
          style={GREEN_HEADER_STYLE}
        >
          Amount
        </th>
      </tr>
    </thead>
  );

  const renderBoqRow = (row: PrintableBoqRow) => {
    const hasMetrics = Boolean(
      row.unit ||
        row.quantity > 0 ||
        row.materialPrice > 0 ||
        row.materialAmount > 0 ||
        row.laborPrice > 0 ||
        row.laborAmount > 0 ||
        row.rowTotal > 0
    );
    const fmtPriceCell = (n: number) => (n > 0 ? n.toLocaleString('th-TH') : hasMetrics ? '-' : '');

    if (row.type === 'single') {
      const descFg = row.cellStyles?.description?.fg;
      return (
        <tr key={row.key} className="align-top">
          <td
            style={getCellInlineStyle(row.cellStyles, 'items')}
            className="border-x border-black p-1 text-center font-mono align-top"
          >
            {row.itemCode}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'description')}
            className="border-r border-black p-1"
          >
            <div
              className={`font-semibold whitespace-pre-line ${descFg ? '' : 'text-black'}`}
              style={descFg ? { color: descFg } : undefined}
            >
              {row.description}
            </div>
            {row.specification && (
              <div
                className={`whitespace-pre-line pl-2 text-[9px] sm:text-[9.5px] ${descFg ? '' : 'text-black'}`}
                style={descFg ? { color: descFg } : undefined}
              >
                {row.specification}
              </div>
            )}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'unit')}
            className="border-r border-black p-1 text-center font-medium"
          >
            {row.unit}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'quantity')}
            className="border-r border-black p-1 text-center font-mono"
          >
            {row.quantity > 0 ? row.quantity : ''}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'materialPrice')}
            className="border-r border-black p-1 text-right font-mono"
          >
            {fmtPriceCell(row.materialPrice)}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'materialAmount')}
            className="border-r border-black p-1 text-right font-mono"
          >
            {fmtPriceCell(row.materialAmount)}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'laborPrice')}
            className="border-r border-black p-1 text-right font-mono"
          >
            {fmtPriceCell(row.laborPrice)}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'laborAmount')}
            className="border-r border-black p-1 text-right font-mono"
          >
            {fmtPriceCell(row.laborAmount)}
          </td>
          <td
            style={getCellInlineStyle(row.cellStyles, 'total')}
            className="border-r border-black p-1 text-right font-mono font-semibold"
          >
            {fmtPriceCell(row.rowTotal)}
          </td>
        </tr>
      );
    }

    if (row.type === 'category') {
      const span = Math.max(1, Math.min(8, row.titleColSpan || (row.isLongTitle ? 8 : 1)));
      const remainingColKeys = CELL_STYLE_COL_KEYS.slice(1 + span);
      const descFg = row.cellStyles?.description?.fg;
      return (
        <tr key={row.key} className="font-bold align-top">
          <td
            style={getCellInlineStyle(row.cellStyles, 'items')}
            className="border-x border-black p-1 text-center font-mono"
          >
            {row.itemCode}
          </td>
          <td
            colSpan={span}
            style={getCellInlineStyle(row.cellStyles, 'description')}
            className="border-r border-black p-1"
          >
            <div
              className={`font-bold whitespace-pre-line ${descFg ? '' : 'text-black'}`}
              style={descFg ? { color: descFg } : undefined}
            >
              {row.description}
            </div>
          </td>
          {remainingColKeys.map((colKey) => (
            <td
              key={colKey}
              style={getCellInlineStyle(row.cellStyles, colKey)}
              className="border-r border-black p-1"
            ></td>
          ))}
        </tr>
      );
    }

    const descFg = row.cellStyles?.description?.fg;
    const itemsFg = row.cellStyles?.items?.fg;
    return (
      <tr key={row.key} className="align-top">
        <td
          style={getCellInlineStyle(row.cellStyles, 'items')}
          className={`border-x border-black p-1 text-center font-mono ${itemsFg ? '' : 'text-black'}`}
        >
          {row.itemCode}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'description')}
          className={`border-r border-black p-1 ${
            row.isSelfSub ? '' : row.hasSubCode ? 'pl-1.5' : 'pl-3'
          }`}
        >
          <div
            className={`whitespace-pre-line ${descFg ? '' : 'text-black'} ${
              row.isSelfSub ? 'font-bold' : 'font-normal'
            }`}
            style={descFg ? { color: descFg } : undefined}
          >
            {row.description}
          </div>
          {row.specification && (
            <div
              className={`whitespace-pre-line pl-3 text-[9px] sm:text-[9.5px] ${descFg ? '' : 'text-black'}`}
              style={descFg ? { color: descFg } : undefined}
            >
              {row.specification}
            </div>
          )}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'unit')}
          className="border-r border-black p-1 text-center font-medium"
        >
          {row.unit}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'quantity')}
          className="border-r border-black p-1 text-center font-mono"
        >
          {row.quantity > 0 ? row.quantity : ''}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'materialPrice')}
          className="border-r border-black p-1 text-right font-mono"
        >
          {fmtPriceCell(row.materialPrice)}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'materialAmount')}
          className="border-r border-black p-1 text-right font-mono"
        >
          {fmtPriceCell(row.materialAmount)}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'laborPrice')}
          className="border-r border-black p-1 text-right font-mono"
        >
          {fmtPriceCell(row.laborPrice)}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'laborAmount')}
          className="border-r border-black p-1 text-right font-mono"
        >
          {fmtPriceCell(row.laborAmount)}
        </td>
        <td
          style={getCellInlineStyle(row.cellStyles, 'total')}
          className="border-r border-black p-1 text-right font-mono font-semibold"
        >
          {fmtPriceCell(row.rowTotal)}
        </td>
      </tr>
    );
  };

  const isScaled = fitScale < 0.99 && zoomMode === 'fit';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Mobile / narrow-screen Fit-to-Width vs 100% zoom toggle */}
      {fitScale < 0.99 && (
        <div className="no-print w-full flex items-center justify-between gap-2 mb-2 px-1">
          <span className="text-[11px] text-slate-500 font-medium">
            {zoomMode === 'fit' ? 'แสดงเต็มใบพอดีจอ (จีบนิ้วซูมได้)' : 'ขนาดจริง 100% (เลื่อนซ้าย-ขวาได้)'}
          </span>
          <div className="inline-flex items-center bg-white border border-slate-300 rounded-lg p-0.5 text-[11px] font-semibold shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`px-2.5 py-1 rounded-md transition ${
                zoomMode === 'fit' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เห็นทั้งใบ
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('actual')}
              className={`px-2.5 py-1 rounded-md transition ${
                zoomMode === 'actual' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ขนาดจริง 100%
            </button>
          </div>
        </div>
      )}

      <div
        ref={outerRef}
        className={`a4-scale-outer w-full ${
          isScaled ? 'overflow-hidden' : 'overflow-x-auto'
        } print:overflow-visible`}
        style={isScaled && innerHeight ? { height: `${Math.ceil(innerHeight * fitScale)}px` } : undefined}
      >
        <div
          ref={innerRef}
          className="a4-scale-inner flex flex-col items-start md:items-center gap-6 print:gap-0 print:items-center"
          style={
            isScaled
              ? {
                  width: '210mm',
                  transform: `scale(${fitScale})`,
                  transformOrigin: 'top left',
                }
              : undefined
          }
        >
      {/* BOQ Quotation Pages (auto-paginated across 1 or more A4 sheets) */}
      {boqPages.map((pageSlice, pageIdx) => {
        const pageNumber = pageIdx + 1;
        return (
          <div
            key={`boq-page-${pageIdx}`}
            className={`print-sheet ${
              pageIdx > 0 ? 'print-break-page' : ''
            } w-[210mm] min-w-[210mm] shrink-0 md:mx-auto bg-white p-[8mm] sm:p-[10mm] shadow-xl border border-slate-300 print:shadow-none print:border-none print:p-[8mm] print:max-w-none print:w-full flex flex-col justify-start leading-normal text-black box-border min-h-[285mm] sm:min-h-[295mm]`}
          >
            <div className="flex-1 flex flex-col">
              {renderHeaderAndInfo(pageNumber)}

              {/* Table of BOQ Items — flex-1 wrapper + h-full table guarantees uniform bottom border on every A4 page */}
              <div className="flex-1 flex flex-col">
                <table className="w-full flex-1 h-full border-collapse border border-black text-[9.5px] sm:text-[10px] mb-0">
                  {renderTableHeader()}
                  <tbody>
                    {pageSlice.rows.map((row) => renderBoqRow(row))}

                    {/* Vertical-line spacer automatically stretching cleanly to the exact uniform bottom margin of every A4 page */}
                    <tr className="h-full" style={{ minHeight: '6mm' }}>
                      <td className={`border-x border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                      <td className={`border-r border-black ${!pageSlice.isLastPage ? 'border-b' : ''}`}></td>
                    </tr>

                  {/* Final BOQ page: Subtotal + Customer Totals (NO overhead row) */}
                  {pageSlice.isLastPage && (
                    <>
                      <tr
                        className="bg-[#b4c6e7] font-bold text-center border-t border-b border-black text-[9.5px] sm:text-[10px]"
                        style={BLUE_SUBTOTAL_STYLE}
                      >
                        <td
                          colSpan={4}
                          className="border-x border-black p-1 text-center font-bold"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          สรุปหมวดค่าแรงงานและอุปกรณ์
                        </td>
                        <td
                          className="border-r border-black p-1 font-mono text-center"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          -
                        </td>
                        <td
                          className="border-r border-black p-1 text-right font-mono font-bold"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          {totalMaterial > 0 ? totalMaterial.toLocaleString('th-TH') : '-'}
                        </td>
                        <td
                          className="border-r border-black p-1 font-mono text-center"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          -
                        </td>
                        <td
                          className="border-r border-black p-1 text-right font-mono font-bold"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          {totalLabour > 0 ? totalLabour.toLocaleString('th-TH') : '-'}
                        </td>
                        <td
                          className="border-r border-black p-1 text-right font-mono font-bold"
                          style={BLUE_SUBTOTAL_STYLE}
                        >
                          {subtotal.toLocaleString('th-TH')}
                        </td>
                      </tr>

                      {/* Remarks & Financial Totals (Customer-facing: no Overhead & Profit line) */}
                      <tr>
                        <td
                          colSpan={4}
                          rowSpan={summaryRowSpan}
                          className="border-x border-b border-black p-2 sm:p-2.5 align-top"
                        >
                          <div className="space-y-1 text-[9.5px] sm:text-[10px]">
                            <div className="font-bold">
                              หมายเหตุ : {activeRev?.notes || 'ระยะเวลาในการดำเนินงาน 30 วัน'}
                            </div>
                            <div className="font-bold mt-1.5">เงื่อนไขในการชำระเงิน</div>
                            <div className="text-black whitespace-pre-line pl-2">
                              {activeRev?.paymentTerms || '- เบิกหลังส่งมอบงาน เครดิต 30 วัน'}
                            </div>
                          </div>
                        </td>

                        <td
                          colSpan={4}
                          className="border-r border-b border-black p-1 pl-2 text-left font-semibold text-[9.5px] sm:text-[10px]"
                        >
                          ค่าใช้จ่ายทั้งหมด
                        </td>
                        <td className="border-r border-b border-black p-1 text-right font-mono font-semibold text-[9.5px] sm:text-[10px]">
                          {subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={4}
                          className="border-r border-b border-black p-1 pl-2 text-left font-semibold text-[9.5px] sm:text-[10px]"
                        >
                          ค่าดำเนินการและผลกำไร
                        </td>
                        <td className="border-r border-b border-black p-1 text-right font-mono font-semibold text-[9.5px] sm:text-[10px]">
                          {overheadAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={4}
                          className="border-r border-b border-black p-1 pl-2 text-left font-semibold text-[9.5px] sm:text-[10px]"
                        >
                          ราคารวมทั้งหมด
                        </td>
                        <td className="border-r border-b border-black p-1 text-right font-mono font-semibold text-[9.5px] sm:text-[10px]">
                          {totalBeforeVat.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={4}
                          className="border-r border-b border-black p-1 pl-2 text-left font-semibold text-[9.5px] sm:text-[10px]"
                        >
                          ภาษีมูลค่าเพิ่ม {vatRate}%
                        </td>
                        <td className="border-r border-b border-black p-1 text-right font-mono font-semibold text-[9.5px] sm:text-[10px]">
                          {vatAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>

                      <tr>
                        <td
                          colSpan={4}
                          className="border-r border-b border-black p-1 pl-2 text-left font-bold text-[9.5px] sm:text-[10px]"
                        >
                          รวมยอดเงินทั้งหมด
                        </td>
                        <td className="border-r border-b border-black p-1 text-right font-mono font-bold text-[10.5px] sm:text-[11px] underline">
                          {grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
              </div>

              {/* 3 Authentic Signature Boxes (strictly on the final BOQ page) */}
              {pageSlice.isLastPage && (
                <>
                  <div
                    className="border-x border-b border-black grid grid-cols-3 text-center text-[9.5px] sm:text-[10px] bg-white break-inside-avoid page-break-inside-avoid"
                    style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
                  >
                    {/* Col 1: ผู้ตกลงรับราคา */}
                    <div className="p-2 sm:p-2.5 pb-2.5 border-r border-black flex flex-col justify-between min-h-[110px]">
                      <div className="font-bold text-black h-5 flex items-center justify-center">
                        ผู้ตกลงรับราคา
                      </div>
                      <div className="flex-1 flex flex-col items-center justify-end">
                        <div className="h-9 flex items-end justify-center mb-1">
                          {activeRev?.clientSignatureUrl ? (
                            <img
                              src={activeRev.clientSignatureUrl}
                              alt="Client Signature"
                              className="h-8 max-w-[150px] object-contain"
                            />
                          ) : null}
                        </div>
                        <div className="w-[160px] border-b border-dashed border-black mx-auto"></div>
                        <div className="h-4 flex items-center justify-center text-[9px] sm:text-[9.5px] text-black font-medium mt-0.5">
                          {activeRev?.clientSignerName ? `(${activeRev.clientSignerName})` : ''}
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 w-[160px] mx-auto text-[9px] sm:text-[9.5px] mt-2">
                        <span className="shrink-0 text-black">วันที่</span>
                        <div className="flex-1 border-b border-dashed border-black relative flex items-center justify-center h-4">
                          {activeRev?.clientSignedDate ? (
                            <span className="font-mono text-[9px] sm:text-[9.5px] text-black absolute bottom-0.5 text-center">
                              {new Date(activeRev.clientSignedDate).toLocaleDateString('th-TH')}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Col 2: ผู้จัดทำและเสนอราคา */}
                    <div className="p-2 sm:p-2.5 pb-2.5 border-r border-black flex flex-col justify-between min-h-[110px]">
                      <div className="font-bold text-black h-5 flex items-center justify-center">
                        ผู้จัดทำและเสนอราคา
                      </div>
                      <div className="flex-1 flex flex-col items-center justify-end">
                        <div className="h-9 flex items-end justify-center mb-1">
                          {activeRev?.preparedSignatureUrl ? (
                            <img
                              src={activeRev.preparedSignatureUrl}
                              alt="Prepared Signature"
                              className="h-8 max-w-[150px] object-contain"
                            />
                          ) : null}
                        </div>
                        <div className="w-[160px] border-b border-dashed border-black mx-auto"></div>
                        <div className="h-4 flex items-center justify-center text-[9px] sm:text-[9.5px] text-black font-medium mt-0.5">
                          ({activeRev?.preparedBy || 'วรัญญา คำดำ'})
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 w-[160px] mx-auto text-[9px] sm:text-[9.5px] mt-2">
                        <span className="shrink-0 text-black">วันที่</span>
                        <div className="flex-1 border-b border-dashed border-black relative flex items-center justify-center h-4">
                          {activeRev?.preparedDate || formattedDocDate ? (
                            <span className="font-mono text-[9px] sm:text-[9.5px] text-black absolute bottom-0.5 text-center">
                              {activeRev?.preparedDate
                                ? new Date(activeRev.preparedDate).toLocaleDateString('th-TH')
                                : formattedDocDate}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Col 3: บริษัท เทคนิคอล วอเตอร์ จำกัด */}
                    <div className="p-2 sm:p-2.5 pb-2.5 flex flex-col justify-between min-h-[110px]">
                      <div className="font-bold text-black h-5 flex items-center justify-center">
                        {company.companyNameTh}
                      </div>
                      <div className="flex-1 flex flex-col items-center justify-end">
                        <div className="h-9 flex items-end justify-center mb-1">
                          {activeRev?.approvedSignatureUrl ? (
                            <img
                              src={activeRev.approvedSignatureUrl}
                              alt="Signature"
                              className="h-8 max-w-[150px] object-contain"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : null}
                        </div>
                        <div className="w-[160px] border-b border-dashed border-black mx-auto"></div>
                        <div className="h-4 flex items-center justify-center text-[9px] sm:text-[9.5px] text-black font-medium mt-0.5">
                          ({activeRev?.approvedBy || 'ผู้มีอำนาจลงนาม / AUTHORIZED SIGNATURE'})
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 w-[160px] mx-auto text-[9px] sm:text-[9.5px] mt-2">
                        <span className="shrink-0 text-black">วันที่</span>
                        <div className="flex-1 border-b border-dashed border-black relative flex items-center justify-center h-4">
                          {activeRev?.approvedDate || formattedDocDate ? (
                            <span className="font-mono text-[9px] sm:text-[9.5px] text-black absolute bottom-0.5 text-center">
                              {activeRev?.approvedDate
                                ? new Date(activeRev.approvedDate).toLocaleDateString('th-TH')
                                : formattedDocDate}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Attached Document Reference Note if exists */}
                  {activeRev?.attachmentName && (
                    <div className="mt-2 text-[10px] sm:text-[10.5px] text-slate-700 bg-blue-50 border border-blue-200 p-2 rounded-lg flex items-center justify-between print:bg-white print:border-none print:p-0 print:text-[9px]">
                      <div>
                        * เอกสารแนบอ้างอิงในระบบ: <strong>{activeRev.attachmentName}</strong>
                      </div>
                      {activeRev.attachmentUrl && (
                        <a
                          href={activeRev.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="no-print text-blue-700 font-bold hover:underline ml-2"
                        >
                          (คลิกดู/พิมพ์ไฟล์แนบต้นฉบับ ↗)
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* Photo Pages: Rendered per user-arranged page with auto-fit grid & optional captions */}
      {photoPages.map((photoPage, photoPageIdx) => {
        const pageNumber = boqPages.length + photoPageIdx + 1;
        const count = photoPage.photos.length;
        const gridClass = count <= 2 ? 'grid-cols-1' : 'grid-cols-2';
        const imgHeightClass =
          count === 1
            ? 'max-h-[195mm]'
            : count === 2
              ? 'max-h-[92mm]'
              : count === 3
                ? 'max-h-[82mm]'
                : count === 4
                  ? 'max-h-[86mm]'
                  : 'max-h-[58mm]';

        return (
          <div
            key={`photo-page-${photoPage.id || photoPageIdx}`}
            className="print-sheet print-break-page w-[210mm] min-w-[210mm] shrink-0 md:mx-auto bg-white p-[8mm] sm:p-[10mm] shadow-xl border border-slate-300 print:shadow-none print:border-none print:p-[8mm] print:max-w-none print:w-full flex flex-col justify-start leading-normal text-black box-border"
          >
            {renderHeaderAndInfo(pageNumber)}

            <table className="w-full border-collapse border border-black text-[9.5px] sm:text-[10px] mb-3">
              {renderTableHeader()}
            </table>

            <div className={`flex-1 grid ${gridClass} gap-4 py-2 content-start items-start`}>
              {photoPage.photos.map((photo, pIdx) => {
                const isSpanFull = count === 3 && pIdx === 0;
                return (
                  <div
                    key={photo.id || pIdx}
                    className={`w-full flex flex-col items-center justify-center ${
                      isSpanFull ? 'col-span-2' : ''
                    }`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `ภาพถ่ายประกอบที่ ${pIdx + 1}`}
                      className={`${imgHeightClass} max-w-full object-contain`}
                    />
                    {photo.caption && photo.caption.trim() !== '' && (
                      <div className="mt-1.5 text-[10.5px] sm:text-[11px] font-semibold text-black text-center whitespace-pre-line">
                        {photo.caption}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
        </div>
      </div>
    </div>
  );
}
