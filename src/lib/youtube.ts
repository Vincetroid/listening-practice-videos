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
  startTime: number;
  endTime: number;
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

export async function getTranscriptSegment(videoId: string): Promise<{ startTime: number; endTime: number; expectedText: string } | null> {
  let transcript: TranscriptResponse[];
  try {
    transcript = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'en' });
  } catch {
    return null;
  }

  if (!transcript || transcript.length === 0) return null;

  // Skip the first 30 seconds to avoid intros, pick a random window
  const minOffset = 30000;
  const eligible = transcript.filter(t => t.offset >= minOffset);
  if (eligible.length < 3) return null;

  // Pick a random starting entry (not too close to the end)
  const maxStart = Math.max(0, eligible.length - 5);
  const startIdx = Math.floor(Math.random() * maxStart);

  // Collect entries that span ~5 seconds from the start entry
  const startEntry = eligible[startIdx];
  const targetEnd = startEntry.offset + 5000;

  const window: TranscriptResponse[] = [];
  for (let i = startIdx; i < eligible.length; i++) {
    if (eligible[i].offset > targetEnd) break;
    window.push(eligible[i]);
  }

  if (window.length === 0) return null;

  const expectedText = window
    .map(e => e.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (expectedText.split(' ').length < 3) return null;

  const startTime = Math.floor(startEntry.offset / 1000);
  const lastEntry = window[window.length - 1];
  const endTime = Math.ceil((lastEntry.offset + (lastEntry.duration ?? 2000)) / 1000);

  return { startTime, endTime, expectedText };
}
