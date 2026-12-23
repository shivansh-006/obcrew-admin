'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Columns2,
} from 'lucide-react';
import { getDocumentFile, type CrewDocument } from '@/lib/crew-api';
import { CrewErrorState } from '@/components/crew/CrewErrorState';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export const REJECTION_REASON_PRESETS = [
  'Image is blurry / unreadable',
  'Document edges are cropped',
  'Expired document',
  'Wrong document uploaded',
  'Name mismatch with profile',
  'Heavy glare or flash',
];

const ID_DOC_TYPES = new Set(['AADHAAR', 'DRIVING_LICENSE', 'PAN']);

function formatLabel(value: string) {
  return value.replace(/_/g, ' ');
}

interface DocumentViewerModalProps {
  crewId: string;
  doc: CrewDocument;
  docs?: CrewDocument[];
  profilePhotoDoc?: CrewDocument | null;
  onSelectDoc?: (doc: CrewDocument) => void;
  onAccept?: (doc: CrewDocument) => Promise<void> | void;
  onReject?: (doc: CrewDocument, reason: string) => Promise<void> | void;
  isReviewing?: boolean;
  reviewError?: string | null;
  onClose: () => void;
}

export function DocumentViewerModal({
  crewId,
  doc,
  docs = [],
  profilePhotoDoc,
  onSelectDoc,
  onAccept,
  onReject,
  isReviewing = false,
  reviewError = null,
  onClose,
}: DocumentViewerModalProps) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fitWidth, setFitWidth] = useState<number | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [showRejectBar, setShowRejectBar] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectValidation, setRejectValidation] = useState('');
  const viewportRef = useRef<HTMLDivElement>(null);

  const currentIndex = docs.findIndex((d) => d.id === doc.id);
  const hasPrev = currentIndex > 0 && Boolean(onSelectDoc);
  const hasNext = currentIndex >= 0 && currentIndex < docs.length - 1 && Boolean(onSelectDoc);
  const canCompare = Boolean(
    profilePhotoDoc && profilePhotoDoc.id !== doc.id && ID_DOC_TYPES.has(doc.docType)
  );
  const canReview = !doc.isLocked && doc.status !== 'ACCEPTED' && Boolean(onAccept || onReject);

  const { data: blob, isPending, isError, error, refetch } = useQuery({
    queryKey: ['crew', 'file', crewId, doc.id],
    queryFn: () => getDocumentFile(crewId, doc.id),
    staleTime: 5 * 60_000,
  });

  const { data: selfieBlob, isPending: isSelfieLoading } = useQuery({
    queryKey: ['crew', 'file', crewId, profilePhotoDoc?.id],
    queryFn: () => getDocumentFile(crewId, profilePhotoDoc!.id),
    enabled: showCompare && canCompare && Boolean(profilePhotoDoc?.id),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setFileUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setFileUrl(null);
    };
  }, [blob]);

  useEffect(() => {
    if (!selfieBlob) return;
    const url = URL.createObjectURL(selfieBlob);
    setSelfieUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setSelfieUrl(null);
    };
  }, [selfieBlob]);

  // Reset per-document UI when navigating between docs
  useEffect(() => {
    setZoom(1);
    setFitWidth(null);
    setShowRejectBar(false);
    setRejectReason('');
    setRejectValidation('');
    if (!canCompare) setShowCompare(false);
  }, [doc.id, canCompare]);

  const goPrev = () => {
    if (hasPrev && onSelectDoc) onSelectDoc(docs[currentIndex - 1]);
  };
  const goNext = () => {
    if (hasNext && onSelectDoc) onSelectDoc(docs[currentIndex + 1]);
  };

  // Keyboard shortcuts: Esc, ←/→ navigate, A accept, R reject
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        if (showRejectBar) setShowRejectBar(false);
        else onClose();
        return;
      }
      if (isTyping || isReviewing) return;

      if (e.key === 'ArrowLeft' && hasPrev && onSelectDoc) {
        onSelectDoc(docs[currentIndex - 1]);
      } else if (e.key === 'ArrowRight' && hasNext && onSelectDoc) {
        onSelectDoc(docs[currentIndex + 1]);
      } else if ((e.key === 'a' || e.key === 'A') && canReview && onAccept) {
        onAccept(doc);
      } else if ((e.key === 'r' || e.key === 'R') && canReview && onReject) {
        setShowRejectBar(true);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [
    onClose,
    showRejectBar,
    isReviewing,
    hasPrev,
    hasNext,
    onSelectDoc,
    docs,
    currentIndex,
    canReview,
    onAccept,
    onReject,
    doc,
  ]);

  const fileType = blob?.type ?? '';
  const isImage = fileType.startsWith('image/');
  const isPdf = fileType === 'application/pdf';

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const box = viewportRef.current;
    if (!box) return;
    const availableWidth = showCompare && canCompare ? box.clientWidth / 2 - 24 : box.clientWidth - 32;
    const scale = Math.min(
      availableWidth / img.naturalWidth,
      (box.clientHeight - 32) / img.naturalHeight,
      1
    );
    setFitWidth(Math.max(1, Math.floor(img.naturalWidth * scale)));
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectValidation('Please select or enter a rejection reason.');
      return;
    }
    setRejectValidation('');
    if (onReject) await onReject(doc, trimmed);
  };

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)));
  const resetZoom = () => setZoom(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/70 backdrop-blur-sm p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${formatLabel(doc.docType)} preview`}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-white rounded-2xl border border-[#A3B197]/50 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#A3B197]/35 bg-[#EAF2EF] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-[#4C5E57] shrink-0" />
            <span className="text-sm font-bold text-[#101817] truncate">
              {formatLabel(doc.docType)}
            </span>
            <span className="px-2 py-0.5 rounded border border-[#A3B197]/50 bg-white text-[10px] font-bold uppercase text-[#263431]">
              {formatLabel(doc.status)}
            </span>
            {docs.length > 1 && currentIndex >= 0 && (
              <span className="text-[11px] font-mono text-[#4C5E57]">
                {currentIndex + 1} / {docs.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {canCompare && (
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  showCompare
                    ? 'bg-[#101817] text-[#D5E24A] border-[#101817]'
                    : 'bg-white text-[#263431] border-[#A3B197]/50 hover:bg-white/80'
                }`}
                title="Compare side-by-side with Profile Photo"
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Compare Selfie</span>
              </button>
            )}

            {isImage && fileUrl && (
              <>
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={zoom <= MIN_ZOOM}
                  title="Zoom out"
                  className="p-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-11 text-center text-xs font-semibold text-[#263431] tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={zoomIn}
                  disabled={zoom >= MAX_ZOOM}
                  title="Zoom in"
                  className="p-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetZoom}
                  disabled={zoom === 1}
                  title="Reset zoom"
                  className="p-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <span className="w-px h-5 bg-[#A3B197]/40 mx-0.5" />
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close document preview"
              className="p-1.5 rounded-lg text-[#4C5E57] hover:text-[#101817] hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          ref={viewportRef}
          className={`flex-1 min-h-[55vh] max-h-[66vh] bg-[#EAF2EF]/60 overflow-auto ${
            showCompare && canCompare ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#A3B197]/40' : 'flex'
          }`}
        >
          <div className={`flex overflow-auto ${showCompare && canCompare ? 'h-full p-2' : 'w-full h-full'}`}>
            {isPending ? (
              <div className="m-auto flex items-center gap-2 text-xs text-[#4C5E57]">
                <Loader2 className="h-4 w-4 animate-spin text-[#101817]" />
                Loading document…
              </div>
            ) : isError ? (
              <div className="m-auto">
                <CrewErrorState
                  error={error}
                  onRetry={() => refetch()}
                  notFoundText="Document file not found."
                />
              </div>
            ) : !fileUrl ? null : isImage ? (
              <img
                src={fileUrl}
                alt={formatLabel(doc.docType)}
                onLoad={handleImageLoad}
                style={fitWidth ? { width: fitWidth * zoom } : undefined}
                className={`m-auto p-3 max-w-none ${fitWidth ? '' : 'invisible'}`}
              />
            ) : isPdf ? (
              <iframe
                src={fileUrl}
                title={formatLabel(doc.docType)}
                className="w-full h-full min-h-[52vh] border-0 bg-white"
              />
            ) : (
              <div className="m-auto flex flex-col items-center gap-3 text-center px-6">
                <p className="text-xs text-[#4C5E57]">Preview not available for this file type.</p>
                <a
                  href={fileUrl}
                  download={doc.docType}
                  className="px-3 py-1.5 rounded-lg bg-[#D5E24A] hover:bg-[#C6D43B] text-[#101817] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              </div>
            )}
          </div>

          {showCompare && canCompare && (
            <div className="flex flex-col items-center justify-center p-3 bg-white/60 overflow-auto">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4C5E57] mb-2">
                Profile Photo (Selfie)
              </span>
              {isSelfieLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#4C5E57]" />
              ) : selfieUrl ? (
                <img
                  src={selfieUrl}
                  alt="Profile Photo"
                  className="max-h-[52vh] max-w-full rounded-xl object-contain border border-[#A3B197]/40 bg-white"
                />
              ) : (
                <p className="text-xs text-[#4C5E57]">Could not load profile photo.</p>
              )}
            </div>
          )}
        </div>

        {/* Inline Reject Reason Bar */}
        {showRejectBar && canReview && onReject && (
          <form
            onSubmit={handleRejectSubmit}
            className="border-t border-[#D94B45]/30 bg-[#FEF2F2] px-4 py-3 space-y-2.5"
          >
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRejectReason(preset);
                    setRejectValidation('');
                  }}
                  className={`px-2.5 py-1 rounded-full border text-[10.5px] font-semibold transition-colors ${
                    rejectReason === preset
                      ? 'bg-[#D94B45] text-white border-[#D94B45]'
                      : 'bg-white text-[#263431] border-[#D94B45]/35 hover:bg-[#FEE2E2]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectValidation) setRejectValidation('');
                }}
                placeholder="Reason sent to crew app…"
                className="flex-1 rounded-lg border border-[#A3B197]/60 bg-white px-3 py-2 text-xs text-[#101817] outline-none focus:border-[#D94B45]"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={isReviewing}
                  className="px-3.5 py-2 rounded-lg bg-[#D94B45] hover:bg-[#C03D37] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isReviewing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Reject
                </button>
                <button
                  type="button"
                  onClick={() => setShowRejectBar(false)}
                  disabled={isReviewing}
                  className="px-3 py-2 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#263431]"
                >
                  Cancel
                </button>
              </div>
            </div>
            {rejectValidation && (
              <p className="text-[11px] font-medium text-[#C03D37]">{rejectValidation}</p>
            )}
          </form>
        )}

        {/* Footer Actions & Navigation */}
        <div className="px-4 py-3 border-t border-[#A3B197]/35 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {docs.length > 1 && onSelectDoc && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!hasPrev}
                  className="px-2.5 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817] hover:bg-[#EAF2EF] disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!hasNext}
                  className="px-2.5 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817] hover:bg-[#EAF2EF] disabled:opacity-40 inline-flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <span className="hidden lg:inline text-[10.5px] text-[#4C5E57] ml-2">
              Shortcuts: ← / → navigate · A accept · R reject
            </span>
          </div>

          <div className="flex items-center gap-2">
            {reviewError && (
              <span className="text-[11px] font-medium text-[#C83731] mr-2">{reviewError}</span>
            )}
            {canReview ? (
              <>
                {onReject && (
                  <button
                    type="button"
                    onClick={() => setShowRejectBar((v) => !v)}
                    disabled={isReviewing}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#D94B45]/10 text-[#D94B45] border border-[#D94B45]/40 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                {onAccept && (
                  <button
                    type="button"
                    onClick={() => onAccept(doc)}
                    disabled={isReviewing}
                    className="px-4 py-2 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                  >
                    {isReviewing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Accept{hasNext ? ' & Next' : ''}
                  </button>
                )}
              </>
            ) : (
              <span className="text-xs font-semibold text-[#1B744C] inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {doc.status === 'ACCEPTED' ? 'Accepted & Locked' : formatLabel(doc.status)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
