import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import enMessages from '../../../messages/en.json';
import viMessages from '../../../messages/vi.json';
import { LoginPhotoLightbox } from '@/features/auth/components/LoginPhotoLightbox';
import { LoginPhotoWall, splitGalleryFrames } from '@/features/auth/components/LoginPhotoWall';
import { LoginShowcase } from '@/features/auth/components/LoginShowcase';
import { BRANDING_QUERY_KEYS, type BrandingResponse } from '@/features/branding/hooks/useBranding';

function renderShowcase(locale: 'vi' | 'en', branding?: BrandingResponse) {
  const messages = locale === 'en' ? enMessages : viMessages;
  if (!branding) {
    return renderToStaticMarkup(
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
        <LoginShowcase />
      </NextIntlClientProvider>
    );
  }
  const queryClient = new QueryClient();
  queryClient.setQueryData(BRANDING_QUERY_KEYS.branding, branding);
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
      <QueryClientProvider client={queryClient}>
        <LoginShowcase />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
}

describe('LoginShowcase, 2-wire LoginPhotoWall & LoginPhotoLightbox (CR-15-02)', () => {
  it('renders 6 curated BEAM sample frames (3 top + 3 bottom) without horizontal track or outside arrows when empty', () => {
    const viHtml = renderShowcase('vi');
    expect(viHtml).toContain('class="login-left"');
    expect(viHtml).toContain('aria-label="Khoảnh khắc CLB BEAM"');
    expect(viHtml).toContain('6 khung (3 trên + 3 dưới)');
    expect(viHtml).toContain('Bấm vào khung ảnh để xem chi tiết');
    expect(viHtml).toContain('aria-label="Dây trên"');
    expect(viHtml).toContain('aria-label="Dây dưới"');
    expect(viHtml).toContain('Gặp mặt đầu kỳ');
    expect(viHtml).toContain('Chuyến đi Thiện nguyện');
    expect(viHtml).toContain('Đêm nhạc BEAM');
    expect((viHtml.match(/class="login-polaroid-svg"/g) ?? [])).toHaveLength(6);
    expect((viHtml.match(/class="login-polaroid-card /g) ?? [])).toHaveLength(6);
    expect(viHtml).not.toContain('login-photo-wall-track');
    expect(viHtml).not.toContain('login-photo-wall-arrow');

    const enHtml = renderShowcase('en');
    expect(enHtml).toContain('6 frames (3 top + 3 bottom)');
    expect(enHtml).toContain('Community Outreach');
    expect(enHtml).toContain('BEAM Acoustic Night');
  });

  it('splits 12, 8, 5, 1 frames cleanly across 2 wires and shows Post badge only for valid postUrl', () => {
    expect(splitGalleryFrames(Array.from({ length: 12 }, (_, i) => i))).toMatchObject({
      splitAt: 6,
      top: [0, 1, 2, 3, 4, 5],
      bottom: [6, 7, 8, 9, 10, 11],
    });
    expect(splitGalleryFrames(Array.from({ length: 8 }, (_, i) => i))).toMatchObject({
      splitAt: 4,
      top: [0, 1, 2, 3],
      bottom: [4, 5, 6, 7],
    });
    expect(splitGalleryFrames(Array.from({ length: 5 }, (_, i) => i))).toMatchObject({
      splitAt: 3,
      top: [0, 1, 2],
      bottom: [3, 4],
    });
    expect(splitGalleryFrames(['only'])).toMatchObject({
      splitAt: 1,
      top: ['only'],
      bottom: [],
    });

    const html = renderShowcase('vi', {
      logoUrl: '/api/v1/branding/logo?v=88',
      wordmarkUrl: '/api/v1/branding/wordmark?v=99',
      updatedAt: '2026-11-26T00:00:00.000Z',
      galleryItems: [
        {
          id: 'g-2',
          title: 'Second Frame',
          caption: 'Caption two',
          postUrl: null,
          imageUrl: '/api/v1/branding/gallery/g-2/image?v=2',
          orderIndex: 1,
          updatedAt: '2026-11-26T00:00:00.000Z',
        },
        {
          id: 'g-1',
          title: 'First Frame',
          caption: 'Full post line 1\nLine 2',
          postUrl: 'https://facebook.com/beamclub/posts/1',
          imageUrl: '/api/v1/branding/gallery/g-1/image?v=1',
          orderIndex: 0,
          updatedAt: '2026-11-26T00:00:00.000Z',
        },
      ],
    });

    expect(html).toContain('2 khung (1 trên + 1 dưới)');
    expect(html).toContain('src="/api/v1/branding/logo?v=88"');
    expect(html).toContain('src="/api/v1/branding/wordmark?v=99"');
    expect(html).toContain('login-polaroid-post-badge');
    expect((html.match(/class="login-polaroid-post-badge"/g) ?? [])).toHaveLength(1);
    expect(html).not.toContain('login-polaroid-svg');
    expect(html.indexOf('First Frame')).toBeLessThan(html.indexOf('Second Frame'));

    const singleWall = renderToStaticMarkup(
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="Asia/Ho_Chi_Minh">
        <LoginPhotoWall
          items={[
            {
              id: 'g-only',
              title: 'Solo Frame',
              caption: null,
              postUrl: 'javascript:alert(1)',
              imageUrl: '/api/v1/branding/gallery/g-only/image?v=1',
              orderIndex: 0,
              updatedAt: '2026-11-26T00:00:00.000Z',
            },
          ]}
        />
      </NextIntlClientProvider>
    );
    expect(singleWall).toContain('1 frames');
    expect(singleWall).toContain('aria-label="Top wire"');
    expect(singleWall).not.toContain('aria-label="Bottom wire"');
    expect(singleWall).not.toContain('login-polaroid-post-badge');
  });

  it('renders 2-column LoginPhotoLightbox cleanly, gates unsafe URLs, and handles closed state', () => {
    const frames = [
      {
        id: 'f-1',
        title: 'Acoustic Night',
        caption: 'Paragraph one\n\nParagraph two',
        postUrl: 'https://facebook.com/beamclub/posts/acoustic',
        imageUrl: '/api/v1/branding/gallery/f-1/image?v=1',
      },
      {
        id: 'f-2',
        title: 'Internal Workshop',
        caption: 'No external link',
        postUrl: null,
        imageUrl: '/api/v1/branding/gallery/f-2/image?v=2',
      },
      {
        id: 'f-3',
        title: 'Blocked Script Link',
        caption: null,
        postUrl: 'javascript:alert(1)',
        sampleScene: 'hackathon' as const,
      },
    ];

    const closedHtml = renderToStaticMarkup(
      <NextIntlClientProvider locale="vi" messages={viMessages} timeZone="Asia/Ho_Chi_Minh">
        <LoginPhotoLightbox frames={frames} currentIndex={null} onClose={vi.fn()} onStep={vi.fn()} />
      </NextIntlClientProvider>
    );
    expect(closedHtml).toBe('');

    const openTopHtml = renderToStaticMarkup(
      <NextIntlClientProvider locale="vi" messages={viMessages} timeZone="Asia/Ho_Chi_Minh">
        <LoginPhotoLightbox frames={frames} currentIndex={0} onClose={vi.fn()} onStep={vi.fn()} />
      </NextIntlClientProvider>
    );
    expect(openTopHtml).toContain('role="dialog"');
    expect(openTopHtml).toContain('aria-modal="true"');
    expect(openTopHtml).toContain('Khung 1 / 3');
    expect(openTopHtml).toContain('Dây trên');
    expect(openTopHtml).toContain('Acoustic Night');
    expect(openTopHtml).toContain('Paragraph one');
    expect(openTopHtml).toContain('aria-label="Ảnh trước"');
    expect(openTopHtml).toContain('aria-label="Ảnh tiếp theo"');
    expect(openTopHtml).toContain('href="https://facebook.com/beamclub/posts/acoustic"');
    expect(openTopHtml).toContain('target="_blank"');
    expect(openTopHtml).toContain('rel="noopener noreferrer"');
    expect(openTopHtml).toContain('Xem bài post gốc ↗');

    const bottomNoLinkHtml = renderToStaticMarkup(
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="Asia/Ho_Chi_Minh">
        <LoginPhotoLightbox frames={frames} currentIndex={2} onClose={vi.fn()} onStep={vi.fn()} />
      </NextIntlClientProvider>
    );
    expect(bottomNoLinkHtml).toContain('Frame 3 / 3');
    expect(bottomNoLinkHtml).toContain('Bottom wire');
    expect(bottomNoLinkHtml).toContain('No post link attached to this frame.');
    expect(bottomNoLinkHtml).not.toContain('<a ');
    expect(bottomNoLinkHtml).not.toContain('javascript:');
  });
});
