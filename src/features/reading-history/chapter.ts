import { queryOne } from '@/utils/dom';
import { httpUrl } from '@/utils/url';
import type { ReadingHistorySiteConfig } from './index';

/** What the chapter page says about itself. */
export type ChapterInfo = { workId: string; workTitle: string; chapterTitle: string };

/**
 * The work and chapter the page shows, read with the site's selectors;
 * `null` until the page names both.
 */
export function readChapter(
  { work, chapter }: ReadingHistorySiteConfig,
  doc: Document,
): ChapterInfo | null {
  if (!work || !chapter) return null;
  const link = queryOne(work, doc);
  const workId = workIdFromHref(link?.getAttribute('href') ?? null, doc.baseURI);
  const workTitle = text(link);
  const chapterTitle = text(queryOne(chapter, doc));
  return workId && workTitle && chapterTitle ? { workId, workTitle, chapterTitle } : null;
}

/**
 * A work's id: its page's path, without a trailing slash, so the same work
 * on another of the site's domains is the same entry. `null` without one.
 */
export function workIdFromHref(href: string | null, base: string): string | null {
  const url = httpUrl(href, base);
  return (url && trimTrailingSlashes(new URL(url).pathname)) || null;
}

/**
 * Whether two chapter URLs are the same chapter: same path (bar a trailing
 * slash) and query, on any of the site's domains.
 */
export function isSameChapter(a: string, b: string): boolean {
  try {
    return chapterKey(a) === chapterKey(b);
  } catch {
    return false;
  }
}

/** `href`'s path (bar a trailing slash) and query; throws if it isn't a URL. */
function chapterKey(href: string): string {
  const { pathname, search } = new URL(href);
  return trimTrailingSlashes(pathname) + search;
}

/**
 * The lookbehind only lets a match start at the first slash of a run. Without
 * it, a long run inside the path (the page picks the URL) takes quadratic time.
 */
function trimTrailingSlashes(pathname: string): string {
  return pathname.replace(/(?<!\/)\/+$/, '');
}

function text(el: Element | null | undefined): string {
  return el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}
