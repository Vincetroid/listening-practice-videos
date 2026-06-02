import { YoutubeTranscript, TranscriptResponse } from 'youtube-transcript';

const SEARCH_QUERIES = [
  'ted talk interesting facts',
  'science explained simply',
  'history documentary short',
  'how things work explained',
  'travel vlog english',
  'cooking tutorial english',
  'nature documentary narration',
  'technology explained beginner',
  'english learning podcast',
  'interesting facts about animals',
  'space exploration documentary',
  'art and culture explained',
];

export interface VideoSegment {
  videoId: string;
  title: string;
  startTime: number;    // integer seconds, for display and URL hint
  endTime: number;
  startTimeMs: number;  // raw ms from transcript, for precise IFrame API seek
  endTimeMs: number;
  expectedText: string;
  thumbnail: string;
}

export interface YouTubeSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    thumbnails: { medium: { url: string } };
  };
}

export async function searchRandomVideo(apiKey: string): Promise<YouTubeSearchItem | null> {
  const query = SEARCH_QUERIES[Math.floor(Math.random() * SEARCH_QUERIES.length)];
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoCaption', 'closedCaption');
  url.searchParams.set('relevanceLanguage', 'en');
  url.searchParams.set('videoDuration', 'medium');
  url.searchParams.set('maxResults', '25');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('q', query);

  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`YouTube search failed: ${err}`);
  }
  const data = await res.json();
  const items: YouTubeSearchItem[] = data.items ?? [];
  if (items.length === 0) return null;

  return items[Math.floor(Math.random() * items.length)];
}

export type ClipDuration = 'short-phrase' | 'phrase' | '3s' | '5s';

export async function getTranscriptSegment(
  videoId: string,
  duration: ClipDuration = '5s',
): Promise<{ startTime: number; endTime: number; startTimeMs: number; endTimeMs: number; expectedText: string } | null> {
  let transcript: TranscriptResponse[];
  try {
    transcript = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
  } catch {
    return null;
  }

  if (!transcript || transcript.length === 0) return null;

  const minOffset = 30000;
  const eligible = transcript.filter(t => t.offset >= minOffset);
  if (eligible.length < 2) return null;

  const maxStart = Math.max(0, eligible.length - 5);
  const startIdx = Math.floor(Math.random() * maxStart);
  const startEntry = eligible[startIdx];

  let window: TranscriptResponse[];

  if (duration === 'short-phrase') {
    // Find a single entry with at most 4 words and short duration
    const shortEntry = eligible.slice(startIdx).find(e =>
      e.text.trim().split(/\s+/).length <= 4 &&
      (e.duration ?? 2000) <= 2500
    );
    window = shortEntry ? [shortEntry] : [startEntry];
  } else if (duration === 'phrase') {
    window = [startEntry];
  } else {
    const targetMs = duration === '3s' ? 3000 : 5000;
    window = [];
    for (let i = startIdx; i < eligible.length; i++) {
      if (eligible[i].offset > startEntry.offset + targetMs) break;
      window.push(eligible[i]);
    }
  }

  if (window.length === 0) return null;

  const expectedText = window
    .map(e => e.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (expectedText.trim().length < 2) return null;

  // bufferMs is only used for the integer-second hint (start/end URL params).
  // The IFrame API uses startTimeMs/endTimeMs directly for sub-second precision.
  const bufferMs = duration === 'short-phrase' ? 400 : 200;

  const rawStart = window[0].offset;
  const startTime = Math.max(0, Math.floor((rawStart - bufferMs) / 1000));

  const lastEntry = window[window.length - 1];
  const endTime = Math.ceil((lastEntry.offset + (lastEntry.duration ?? 2000) + bufferMs) / 1000);

  const startTimeMs = Math.max(0, rawStart);
  let endTimeMs = lastEntry.offset + (lastEntry.duration ?? 2000);
  if (duration === 'short-phrase') {
    endTimeMs = Math.min(endTimeMs, startTimeMs + 3000);
  }

  return { startTime, endTime, startTimeMs, endTimeMs, expectedText };
}
