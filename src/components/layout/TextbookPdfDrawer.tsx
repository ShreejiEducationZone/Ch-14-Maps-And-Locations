import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAppContext } from '../../context/AppContext';
import { roadmap } from '../../data/roadmap';
import {
  BOOK_START_PAGE,
  bookPageToPdfPage,
  PDF_AUDIT_BLOCKS,
  PDF_TOTAL_PAGES,
  PdfAuditBlock,
} from '../../data/pdfAuditMap';

const PAGE_MODULES = import.meta.glob<string>('../../assets/textbook/page-*.webp', {
  eager: true,
  import: 'default',
});

const PAGE_IMAGES = Object.keys(PAGE_MODULES)
  .sort()
  .map((key) => PAGE_MODULES[key]);

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 1.5;
const ZOOM_STEP = 0.25;

export interface TextbookPdfDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TextbookPdfDrawer: React.FC<TextbookPdfDrawerProps> = ({ isOpen, onClose }) => {
  const { currentTopicId, chapterCompleted, jumpToSlide } = useAppContext();

  const [pdfPage, setPdfPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [viewportWidth, setViewportWidth] = useState(560);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  // Auto-sync pdfPage to current topic's bookPage whenever the drawer opens
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const activeTopic = roadmap.find((t) => t.id === currentTopicId) ?? roadmap[0];
      setPdfPage(bookPageToPdfPage(activeTopic.bookPage));
      setHoveredBlockId(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentTopicId]);

  // Measure viewer container width via ResizeObserver
  useEffect(() => {
    if (!isOpen) return;
    const el = viewportRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setViewportWidth(w);
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    window.addEventListener('resize', updateWidth);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isOpen]);

  // Preload only adjacent pages (pdfPage - 1 and pdfPage + 1) when open
  useEffect(() => {
    if (!isOpen) return;
    [pdfPage - 1, pdfPage + 1].forEach((p) => {
      if (p >= 1 && p <= PAGE_IMAGES.length) {
        const img = new Image();
        img.src = PAGE_IMAGES[p - 1];
      }
    });
  }, [isOpen, pdfPage]);

  // Keyboard support: Escape to close, ArrowLeft / ArrowRight to flip pages
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        if (document.activeElement?.tagName === 'SELECT') return;
        e.preventDefault();
        setHoveredBlockId(null);
        setPdfPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight') {
        if (document.activeElement?.tagName === 'SELECT') return;
        e.preventDefault();
        setHoveredBlockId(null);
        setPdfPage((p) => Math.min(PDF_TOTAL_PAGES, p + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const pageImageSrc = PAGE_IMAGES[pdfPage - 1] ?? '';
  const blocksForPage = useMemo(
    () => PDF_AUDIT_BLOCKS.filter((b) => b.pdfPage === pdfPage),
    [pdfPage]
  );

  const renderedWidth = Math.round(Math.max(260, viewportWidth - 36) * zoom);
  const zoomPct = Math.round(zoom * 100);

  const handleBlockClick = (block: PdfAuditBlock) => {
    if (!block.covered || !block.topicId) return;
    jumpToSlide(block.topicId, block.slide ?? 1);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/15 z-50"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            aria-label="Textbook PDF Drawer"
            className="fixed top-0 right-0 h-full w-[52vw] min-w-[500px] max-w-[780px] max-sm:w-[96vw] max-sm:min-w-0 bg-white shadow-2xl border-l border-slate-200 z-50 flex flex-col font-sans"
          >
            {/* Minimal Header: Row 1 + Row 2 */}
            <div className="shrink-0 border-b border-slate-200/85 bg-white px-4 py-2.5 flex flex-col gap-2">
              {/* Row 1: Book icon + Chapter PDF title + round X close button */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <BookOpen size={15} />
                  </span>
                  <h2 className="text-sm font-bold text-slate-900 truncate">
                    Chapter 14 · Maps And Locations (Textbook PDF)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close textbook PDF drawer"
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Row 2: Page nav + dropdown (left) & Zoom controls (right) */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setHoveredBlockId(null);
                      setPdfPage((p) => Math.max(1, p - 1));
                    }}
                    disabled={pdfPage <= 1}
                    aria-label="Previous textbook page"
                    className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHoveredBlockId(null);
                      setPdfPage((p) => Math.min(PDF_TOTAL_PAGES, p + 1));
                    }}
                    disabled={pdfPage >= PDF_TOTAL_PAGES}
                    aria-label="Next textbook page"
                    className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronRight size={15} />
                  </button>

                  <select
                    value={pdfPage}
                    onChange={(e) => {
                      setHoveredBlockId(null);
                      setPdfPage(Number(e.target.value));
                    }}
                    aria-label="Select textbook page"
                    className="h-7 px-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-800 tabular-nums cursor-pointer focus:outline-none focus:border-blue-400"
                  >
                    {Array.from({ length: PDF_TOTAL_PAGES }).map((_, idx) => {
                      const n = idx + 1;
                      const bookPg = BOOK_START_PAGE + idx;
                      return (
                        <option key={n} value={n}>
                          Book p. {bookPg} ({n}/{PDF_TOTAL_PAGES})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))}
                    disabled={zoom <= MIN_ZOOM}
                    aria-label="Zoom out"
                    className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="min-w-[42px] text-center text-xs font-semibold text-slate-700 tabular-nums">
                    {zoomPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))}
                    disabled={zoom >= MAX_ZOOM}
                    aria-label="Zoom in"
                    className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable PDF Page Image + Percentage Highlight Overlays */}
            <div
              ref={viewportRef}
              className="flex-1 min-h-0 overflow-auto bg-slate-100/90 p-4 flex justify-center items-start"
            >
              <div
                className="relative inline-block bg-white rounded-lg shadow-sm border border-slate-200/90 shrink-0"
                style={{ width: `${renderedWidth}px` }}
              >
                {pageImageSrc && (
                  <img
                    src={pageImageSrc}
                    alt={`NCERT Class 5 Ch 14 Book page ${BOOK_START_PAGE + pdfPage - 1}`}
                    className="block w-full h-auto rounded-lg select-none"
                    draggable={false}
                  />
                )}

                <div className="absolute inset-0 z-10">
                  {blocksForPage.map((block) => {
                    const isCurrentTopic =
                      block.covered && !chapterCompleted && block.topicId === currentTopicId;
                    const isHovered = hoveredBlockId === block.id;
                    const flipBelow = block.topPct < 18;
                    const alignRight = block.leftPct > 52;

                    const boxStyleClass = isCurrentTopic
                      ? 'bg-blue-500/16 border-2 border-blue-600/85 hover:bg-blue-500/22 cursor-pointer'
                      : block.covered
                      ? 'bg-emerald-500/10 border border-emerald-600/50 hover:bg-emerald-500/18 cursor-pointer'
                      : 'bg-amber-500/14 border border-dashed border-amber-600/85 hover:bg-amber-500/20 cursor-default';

                    const badgeClass = isCurrentTopic
                      ? 'bg-blue-600 text-white'
                      : block.covered
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white';

                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => handleBlockClick(block)}
                        onMouseEnter={() => setHoveredBlockId(block.id)}
                        onMouseLeave={() =>
                          setHoveredBlockId((curr) => (curr === block.id ? null : curr))
                        }
                        onFocus={() => setHoveredBlockId(block.id)}
                        onBlur={() =>
                          setHoveredBlockId((curr) => (curr === block.id ? null : curr))
                        }
                        aria-label={
                          block.covered
                            ? `${block.title} — Jump to Page ${block.pageNumber} Slide ${block.slide}`
                            : `${block.title} — Not covered in simulation`
                        }
                        style={{
                          top: `${block.topPct}%`,
                          left: `${block.leftPct}%`,
                          width: `${block.widthPct}%`,
                          height: `${block.heightPct}%`,
                        }}
                        className={`absolute rounded-md transition-colors text-left focus:outline-none focus:ring-2 focus:ring-blue-500/70 ${boxStyleClass} ${
                          isHovered ? 'z-30' : 'z-10'
                        }`}
                      >
                        <span
                          className={`absolute -top-2 right-1 px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none tabular-nums shadow-2xs pointer-events-none whitespace-nowrap ${badgeClass}`}
                        >
                          {block.covered
                            ? `P${block.pageNumber} · S${block.slide}`
                            : 'Not Covered'}
                        </span>

                        {isHovered && (
                          <div
                            role="tooltip"
                            className={`pointer-events-none absolute z-40 w-max max-w-[290px] rounded-lg bg-slate-900/95 text-white px-2.5 py-1.5 shadow-lg text-left ${
                              flipBelow ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                            } ${alignRight ? 'right-0' : 'left-0'}`}
                          >
                            <div className="text-[11px] font-semibold text-sky-300 leading-snug tabular-nums">
                              {block.covered
                                ? `Page ${block.pageNumber} · Slide ${block.slide} · ${block.stepLabel}`
                                : 'Not Covered in Simulation'}
                            </div>
                            <div className="text-xs font-medium text-white/95 leading-snug mt-0.5">
                              {block.note ?? block.title}
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
