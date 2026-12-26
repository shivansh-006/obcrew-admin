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
import { Badge, Button } from '@/components/ui';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1211]/75 backdrop-blur-sm p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${formatLabel(doc.docType)} preview`}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-white rounded-[24px] border border-white/80 shadow-[0_30px_70px_-20px_rgba(11,18,17,0.75)] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#101817]/10 bg-[#F4F8F5] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-[#101817] truncate">
              {formatLabel(doc.docType)}
            </span>
            <Badge
              variant={
                doc.status === 'ACCEPTED'
                  ? 'emerald'
                  : doc.status === 'REJECTED'
                    ? 'rose'
                    : 'neutral'
              }
              size="xs"
            >
              {formatLabel(doc.status)}
            </Badge>
            {docs.length > 1 && currentIndex >= 0 && (
              <span className="text-[11px] font-mono font-semibold text-[#52645D]">
                {currentIndex + 1} / {docs.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {canCompare && (
              <Button
                variant={showCompare ? 'charcoal' : 'secondary'}
                size="xs"
                onClick={() => setShowCompare((v) => !v)}
                leftIcon={<Columns2 className="h-3.5 w-3.5" />}
                title="Compare side-by-side with Profile Photo"
              >
                <span className="hidden sm:inline">Compare Selfie</span>
              </Button>
            )}

            {isImage && fileUrl && (
              <>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={zoomOut}
                  disabled={zoom <= MIN_ZOOM}
                  title="Zoom out"
                  aria-label="Zoom out"
                  className="px-2"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <span className="w-11 text-center text-xs font-bold text-[#101817] tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={zoomIn}
                  disabled={zoom >= MAX_ZOOM}
                  title="Zoom in"
                  aria-label="Zoom in"
                  className="px-2"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={resetZoom}
                  disabled={zoom === 1}
                  title="Reset zoom"
                  aria-label="Reset zoom"
                  className="px-2"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
                <span className="w-px h-5 bg-[#101817]/15 mx-0.5" />
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close document preview"
              className="p-1.5 rounded-xl text-[#52645D] hover:text-[#101817] hover:bg-[#101817]/[0.06]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Dark Inspection Studio Viewport */}
        <div
          ref={viewportRef}
          className={`flex-1 min-h-[55vh] max-h-[66vh] bg-[#0E1715] overflow-auto custom-scrollbar ${
            showCompare && canCompare
              ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10'
              : 'flex'
          }`}
        >
          <div className={`flex overflow-auto ${showCompare && canCompare ? 'h-full p-3' : 'w-full h-full'}`}>
            {isPending ? (
              <div className="m-auto flex items-center gap-2 text-xs text-[#A5B7AE]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D5E24A]" />
                Loading document…
              </div>
            ) : isError ? (
              <div className="m-auto bg-white rounded-2xl">
                <CrewErrorState
                  error={error}
                  onRetry={() => refetch()}
                  notFoundText="Document file not found."
                />
              </div>
            ) : !fileUrl ? null : isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl}
                alt={formatLabel(doc.docType)}
                onLoad={handleImageLoad}
                style={fitWidth ? { width: fitWidth * zoom } : undefined}
                className={`m-auto p-3 max-w-none rounded-lg ${fitWidth ? '' : 'invisible'}`}
              />
            ) : isPdf ? (
              <iframe
                src={fileUrl}
                title={formatLabel(doc.docType)}
                className="w-full h-full min-h-[52vh] border-0 bg-white"
              />
            ) : (
              <div className="m-auto flex flex-col items-center gap-3 text-center px-6">
                <p className="text-xs text-[#A5B7AE]">Preview not available for this file type.</p>
                <a
                  href={fileUrl}
                  download={doc.docType}
                  className="ob-clay-btn-lime px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              </div>
            )}
          </div>

          {showCompare && canCompare && (
            <div className="flex flex-col items-center justify-center p-4 bg-[#14201D] overflow-auto">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D5E24A] mb-3">
                Profile Photo (Selfie)
              </span>
              {isSelfieLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#D5E24A]" />
              ) : selfieUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selfieUrl}
                  alt="Profile Photo"
                  className="max-h-[52vh] max-w-full rounded-xl object-contain border border-white/15 bg-[#0B1211]"
                />
              ) : (
                <p className="text-xs text-[#A5B7AE]">Could not load profile photo.</p>
              )}
            </div>
          )}
        </div>

        {/* Inline Reject Reason Bar */}
        {showRejectBar && canReview && onReject && (
          <form
            onSubmit={handleRejectSubmit}
            className="border-t border-[#C83731]/25 bg-[#FEF2F2] px-4 sm:px-5 py-3.5 space-y-2.5"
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
                      ? 'bg-[#C83731] text-white border-[#C83731]'
                      : 'bg-white text-[#101817] border-[#C83731]/30 hover:bg-[#FEE2E2]'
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
                className="ob-input flex-1 rounded-xl px-3 py-2 text-xs"
              />
              <div className="flex items-center gap-2 shrink-0">
                <Button type="submit" variant="danger" size="sm" loading={isReviewing}>
                  Confirm Reject
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowRejectBar(false)}
                  disabled={isReviewing}
                >
                  Cancel
                </Button>
              </div>
            </div>
            {rejectValidation && (
              <p className="text-[11px] font-medium text-[#C83731]">{rejectValidation}</p>
            )}
          </form>
        )}

        {/* Footer Actions & Navigation */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#101817]/10 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {docs.length > 1 && onSelectDoc && (
              <>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={goPrev}
                  disabled={!hasPrev}
                  leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={goNext}
                  disabled={!hasNext}
                  rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                >
                  Next
                </Button>
              </>
            )}
            <span className="hidden lg:inline text-[11px] text-[#52645D] ml-2">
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
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => setShowRejectBar((v) => !v)}
                    disabled={isReviewing}
                    leftIcon={<XCircle className="h-3.5 w-3.5" />}
                  >
                    Reject
                  </Button>
                )}
                {onAccept && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => onAccept(doc)}
                    loading={isReviewing}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  >
                    Accept{hasNext ? ' & Next' : ''}
                  </Button>
                )}
              </>
            ) : (
              <span className="text-xs font-bold text-[#1B744C] inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                {doc.status === 'ACCEPTED' ? 'Accepted & Locked' : formatLabel(doc.status)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
