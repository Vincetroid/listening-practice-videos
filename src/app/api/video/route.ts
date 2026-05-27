import { NextResponse } from 'next/server';
import { searchRandomVideo, getTranscriptSegment, VideoSegment } from '@/lib/youtube';

export const dynamic = 'force-dynamic';

export async function GET() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'YOUTUBE_API_KEY not configured' }, { status: 500 });
  }

  // Retry a few times in case a video has no transcript
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const video = await searchRandomVideo(apiKey);
      if (!video) continue;

      const segment = await getTranscriptSegment(video.id.videoId);
      if (!segment) continue;

      const result: VideoSegment = {
        videoId: video.id.videoId,
        title: video.snippet.title,
        thumbnail: video.snippet.thumbnails.medium.url,
        ...segment,
      };

      return NextResponse.json(result);
    } catch (err) {
      console.error(`Attempt ${attempt + 1} failed:`, err);
    }
  }

  return NextResponse.json({ error: 'Could not find a video with captions. Try again.' }, { status: 503 });
}
