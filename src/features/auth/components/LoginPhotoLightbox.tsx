'use client';

import { createElement, useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { isValidGalleryPostUrl } from '@/lib/media';

export type SampleSceneId =
  | 'kickoff'
  | 'workshop'
  | 'hackathon'
  | 'community'
  | 'charity'
  | 'showcase';

export interface LightboxFrame {
  readonly id: string;
  readonly title: string;
  readonly caption: string | null;
  readonly postUrl: string | null;
  readonly imageUrl?: string;
  readonly sampleScene?: SampleSceneId;
}

const SAMPLE_ARTWORK_ELEMENTS: Record<SampleSceneId, ReactNode> = {
  kickoff: (
    <>
      <rect width="240" height="165" fill="#fff0f6" />
      <circle cx="192" cy="36" r="24" fill="#fbcfe8" />
      <rect x="24" y="28" width="98" height="64" rx="8" fill="#ffffff" stroke="#111827" strokeWidth="2.5" />
      <path d="M38 48h52M38 62h68M38 76h38" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
      <circle cx="66" cy="126" r="16" fill="#ec4899" stroke="#111827" strokeWidth="2.5" />
      <circle cx="114" cy="120" r="18" fill="#111827" />
      <circle cx="164" cy="126" r="16" fill="#ffffff" stroke="#111827" strokeWidth="2.5" />
      <path d="M44 158c4-14 40-14 44 0M90 158c5-16 43-16 48 0M142 158c4-14 40-14 44 0" fill="#fbcfe8" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  workshop: (
    <>
      <rect width="240" height="165" fill="#ffe4f0" />
      <rect x="26" y="22" width="188" height="114" rx="10" fill="#ffffff" stroke="#111827" strokeWidth="2.5" />
      <rect x="42" y="38" width="76" height="58" rx="6" fill="#fdf2f8" stroke="#111827" strokeWidth="2" />
      <circle cx="80" cy="67" r="16" fill="#ec4899" stroke="#111827" strokeWidth="2" />
      <path d="M134 44h62M134 60h48M134 76h56" stroke="#111827" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="42" y="108" width="54" height="14" rx="7" fill="#111827" />
      <rect x="104" y="108" width="44" height="14" rx="7" fill="#ec4899" />
      <path d="M188 112l16-16 10 10-16 16z" fill="#fbcfe8" stroke="#111827" strokeWidth="2" />
    </>
  ),
  hackathon: (
    <>
      <rect width="240" height="165" fill="#111827" />
      <rect x="22" y="22" width="196" height="118" rx="10" fill="#1f2937" stroke="#ec4899" strokeWidth="2.5" />
      <circle cx="40" cy="38" r="4" fill="#ec4899" />
      <circle cx="54" cy="38" r="4" fill="#fbcfe8" />
      <circle cx="68" cy="38" r="4" fill="#ffffff" />
      <path d="M40 64l18 14-18 14M70 92h28" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M40 112h82M136 64h62M136 82h46M136 100h54" stroke="#f9a8d4" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="156" y="114" width="44" height="12" rx="6" fill="#ec4899" />
    </>
  ),
  community: (
    <>
      <rect width="240" height="165" fill="#fff5f9" />
      <path d="M22 36l28-14 28 14v30c0 22-28 36-28 36S22 88 22 66z" fill="#ec4899" stroke="#111827" strokeWidth="2.5" />
      <circle cx="50" cy="54" r="9" fill="#ffffff" />
      <rect x="96" y="28" width="122" height="106" rx="12" fill="#ffffff" stroke="#111827" strokeWidth="2.5" />
      <circle cx="132" cy="68" r="14" fill="#fbcfe8" stroke="#111827" strokeWidth="2" />
      <circle cx="178" cy="68" r="14" fill="#ec4899" stroke="#111827" strokeWidth="2" />
      <path d="M114 114c4-14 32-14 36 0M160 114c4-14 32-14 36 0" fill="#111827" />
      <path d="M36 130h44" stroke="#111827" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  charity: (
    <>
      <rect width="240" height="165" fill="#fef3c7" />
      <circle cx="194" cy="40" r="22" fill="#fde68a" stroke="#111827" strokeWidth="2" />
      <path d="M120 124C94 106 72 88 72 64a24 24 0 0 1 48-6 24 24 0 0 1 48 6c0 24-22 42-48 60z" fill="#ec4899" stroke="#111827" strokeWidth="2.5" />
      <rect x="34" y="132" width="172" height="16" rx="8" fill="#ffffff" stroke="#111827" strokeWidth="2.5" />
      <path d="M56 140h46M138 140h46" stroke="#db2777" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  showcase: (
    <>
      <rect width="240" height="165" fill="#f3e8ff" />
      <path d="M30 24l42 54H30zM210 24l-42 54h42z" fill="#fbcfe8" opacity="0.7" />
      <rect x="46" y="42" width="148" height="90" rx="12" fill="#111827" stroke="#ec4899" strokeWidth="2.5" />
      <circle cx="96" cy="88" r="18" fill="#ec4899" />
      <circle cx="144" cy="88" r="18" fill="#fde047" />
      <path d="M74 122h92" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24 148h192" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

export function SampleArtwork({
  scene,
  className = 'login-polaroid-svg',
}: {
  readonly scene: SampleSceneId;
  readonly className?: string;
}) {
  return (
    <svg viewBox="0 0 240 165" className={className} aria-hidden="true">
      {SAMPLE_ARTWORK_ELEMENTS[scene]}
    </svg>
  );
}

function useLightboxKeyboard(
  isOpen: boolean,
  canStep: boolean,
  onClose: () => void,
  onStep: (delta: -1 | 1) => void,
): void {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (canStep && event.key === 'ArrowLeft') onStep(-1);
      else if (canStep && event.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, canStep, onClose, onStep]);
}

function useBodyScrollLock(isOpen: boolean): void {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);
}

function LightboxStage({
  frame,
  canStep,
  onStep,
}: {
  readonly frame: LightboxFrame;
  readonly canStep: boolean;
  readonly onStep: (delta: -1 | 1) => void;
}) {
  const tAuth = useTranslations('auth.showcase');
  return (
    <div className="login-lightbox-stage">
      <button type="button" className="login-lightbox-nav is-prev" aria-label={tAuth('prevFrame')} disabled={!canStep} onClick={() => onStep(-1)}>
        ‹
      </button>
      <div className="login-lightbox-media">
        {frame.imageUrl
          ? createElement('img', { src: frame.imageUrl, alt: frame.title, className: 'login-lightbox-img' })
          : <SampleArtwork scene={frame.sampleScene ?? 'kickoff'} className="login-lightbox-svg" />}
      </div>
      <button type="button" className="login-lightbox-nav is-next" aria-label={tAuth('nextFrame')} disabled={!canStep} onClick={() => onStep(1)}>
        ›
      </button>
    </div>
  );
}

function LightboxDetailsPanel({
  frame,
  currentIndex,
  total,
  splitAt,
  titleId,
  onClose,
}: {
  readonly frame: LightboxFrame;
  readonly currentIndex: number;
  readonly total: number;
  readonly splitAt: number;
  readonly titleId: string;
  readonly onClose: () => void;
}) {
  const tAuth = useTranslations('auth.showcase');
  const tCommon = useTranslations('common');
  const safePostUrl = frame.postUrl && isValidGalleryPostUrl(frame.postUrl) ? frame.postUrl : null;
  const wireLabel = currentIndex < splitAt ? tAuth('wireTop') : tAuth('wireBottom');

  return (
    <div className="login-lightbox-panel">
      <div className="login-lightbox-head">
        <div className="login-lightbox-meta">
          <span className="login-lightbox-counter">{tAuth('frameCounter', { current: currentIndex + 1, total })}</span>
          <span className="login-lightbox-wire">{wireLabel}</span>
        </div>
        <button type="button" className="ui-icon-btn" aria-label={tCommon('close')} onClick={onClose}>✕</button>
      </div>
      <div className="login-lightbox-body">
        <h3 id={titleId} className="login-lightbox-title">{frame.title}</h3>
        {frame.caption ? <p className="login-lightbox-caption">{frame.caption}</p> : null}
      </div>
      <div className="login-lightbox-foot">
        {safePostUrl ? (
          <a href={safePostUrl} target="_blank" rel="noopener noreferrer" className="ui-btn primary is-sm">
            {tAuth('openPostLink')}
          </a>
        ) : (
          <span className="login-lightbox-no-link">{tAuth('noPostLink')}</span>
        )}
        <button type="button" className="ui-btn ghost is-sm" onClick={onClose}>{tCommon('close')}</button>
      </div>
    </div>
  );
}

export function LoginPhotoLightbox({
  frames,
  currentIndex,
  onClose,
  onStep,
}: {
  readonly frames: readonly LightboxFrame[];
  readonly currentIndex: number | null;
  readonly onClose: () => void;
  readonly onStep: (delta: -1 | 1) => void;
}) {
  const titleId = useId();
  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < frames.length;
  const canStep = frames.length > 1;
  useLightboxKeyboard(isOpen, canStep, onClose, onStep);
  useBodyScrollLock(isOpen);

  if (!isOpen || currentIndex === null) return null;
  const frame = frames[currentIndex];
  if (!frame) return null;
  const splitAt = Math.ceil(frames.length / 2);

  const content = (
    <div
      className="login-lightbox-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="login-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <LightboxStage frame={frame} canStep={canStep} onStep={onStep} />
        <LightboxDetailsPanel frame={frame} currentIndex={currentIndex} total={frames.length} splitAt={splitAt} titleId={titleId} onClose={onClose} />
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
