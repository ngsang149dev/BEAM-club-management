'use client';

import { createElement, useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import type { LoginGalleryItemDto } from '@/features/branding/hooks/useBranding';
import { isValidGalleryPostUrl, MAX_LOGIN_GALLERY_ITEMS } from '@/lib/media';
import {
  LoginPhotoLightbox,
  SampleArtwork,
  type LightboxFrame,
  type SampleSceneId,
} from './LoginPhotoLightbox';

const SAMPLE_SCENES: readonly SampleSceneId[] = [
  'kickoff',
  'workshop',
  'hackathon',
  'community',
  'charity',
  'showcase',
];

export function splitGalleryFrames<T>(frames: readonly T[]): {
  readonly splitAt: number;
  readonly top: readonly T[];
  readonly bottom: readonly T[];
} {
  const capped = frames.slice(0, MAX_LOGIN_GALLERY_ITEMS);
  const splitAt = Math.ceil(capped.length / 2);
  return {
    splitAt,
    top: capped.slice(0, splitAt),
    bottom: capped.slice(splitAt),
  };
}

function PolaroidButton({
  frame,
  globalIndex,
  onSelect,
}: {
  readonly frame: LightboxFrame;
  readonly globalIndex: number;
  readonly onSelect: (index: number) => void;
}) {
  const tAuth = useTranslations('auth.showcase');
  const tiltIndex = globalIndex % 4;
  const hasPostUrl = Boolean(frame.postUrl && isValidGalleryPostUrl(frame.postUrl));

  return (
    <button
      type="button"
      className={`login-polaroid-card login-polaroid-tilt-${tiltIndex}`}
      onClick={() => onSelect(globalIndex)}
    >
      <span className="login-polaroid-pin" aria-hidden="true" />
      <span className="login-polaroid-media">
        {frame.imageUrl ? (
          createElement('img', {
            src: frame.imageUrl,
            alt: frame.title,
            className: 'login-polaroid-img',
            draggable: false,
          })
        ) : (
          <SampleArtwork scene={frame.sampleScene ?? 'kickoff'} />
        )}
        {hasPostUrl ? <span className="login-polaroid-post-badge">{tAuth('postBadge')}</span> : null}
      </span>
      <span className="login-polaroid-caption">
        <span className="login-polaroid-title">{frame.title}</span>
        {frame.caption ? <span className="login-polaroid-sub">{frame.caption}</span> : null}
      </span>
    </button>
  );
}

function PolaroidWireRow({
  frames,
  indexOffset,
  wireLabel,
  onSelect,
}: {
  readonly frames: readonly LightboxFrame[];
  readonly indexOffset: number;
  readonly wireLabel: string;
  readonly onSelect: (index: number) => void;
}) {
  if (frames.length === 0) return null;
  const gridStyle = { '--wire-cols': String(frames.length) } as CSSProperties;

  return (
    <div className="login-wire-group" aria-label={wireLabel}>
      <div className="login-wire-rail" aria-hidden="true" />
      <div className="login-wire-grid" style={gridStyle}>
        {frames.map((frame, idx) => (
          <PolaroidButton
            key={frame.id}
            frame={frame}
            globalIndex={indexOffset + idx}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

function buildPhotoWallFrames(
  items: readonly LoginGalleryItemDto[],
  tAuth: ReturnType<typeof useTranslations<'auth.showcase'>>,
): LightboxFrame[] {
  const sortedRealItems = [...items]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .slice(0, MAX_LOGIN_GALLERY_ITEMS);

  if (sortedRealItems.length === 0) {
    return SAMPLE_SCENES.map((scene) => ({
      id: `sample-${scene}`,
      title: tAuth(`samples.${scene}.title`),
      caption: tAuth(`samples.${scene}.caption`),
      postUrl: null,
      sampleScene: scene,
    }));
  }

  return sortedRealItems.map((item) => ({
    id: item.id,
    title: item.title,
    caption: item.caption,
    postUrl: item.postUrl ?? null,
    imageUrl: item.imageUrl,
  }));
}

export function LoginPhotoWall({ items }: { readonly items: readonly LoginGalleryItemDto[] }) {
  const tAuth = useTranslations('auth.showcase');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const frames = buildPhotoWallFrames(items, tAuth);
  const { splitAt, top, bottom } = splitGalleryFrames(frames);

  const handleStep = (delta: -1 | 1) => {
    setSelectedIndex((prev) => {
      if (prev === null || frames.length === 0) return prev;
      return (prev + delta + frames.length) % frames.length;
    });
  };

  return (
    <div className="login-photo-wall" role="region" aria-label={tAuth('galleryLabel')}>
      <div className="login-photo-wall-bar">
        <span className="login-photo-wall-count">
          {bottom.length > 0
            ? tAuth('frameCountSplit', { total: frames.length, top: top.length, bottom: bottom.length })
            : tAuth('frameCount', { count: frames.length })}
        </span>
        <span className="login-photo-wall-hint">{tAuth('clickHint')}</span>
      </div>
      <div className="login-wire-stack">
        <PolaroidWireRow frames={top} indexOffset={0} wireLabel={tAuth('wireTop')} onSelect={setSelectedIndex} />
        <PolaroidWireRow frames={bottom} indexOffset={splitAt} wireLabel={tAuth('wireBottom')} onSelect={setSelectedIndex} />
      </div>
      <LoginPhotoLightbox
        frames={frames}
        currentIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onStep={handleStep}
      />
    </div>
  );
}
