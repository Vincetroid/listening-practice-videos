'use client';

import { useState, useCallback, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import VideoPlayer from '@/components/VideoPlayer';
import AnswerInput from '@/components/AnswerInput';
import { VideoSegment, ClipDuration } from '@/lib/youtube';

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const Page = styled.main`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32px 16px 64px;
  background: radial-gradient(ellipse at top, #1a1a3e 0%, #0d0d1a 60%);
`;

const Header = styled.header`
  width: 100%;
  max-width: 760px;
  text-align: center;
  margin-bottom: 24px;
  animation: ${fadeIn} 0.5s ease both;
`;

const AppTitle = styled.p`
  font-size: 0.8rem;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: #5b9cf6;
  margin-bottom: 12px;
  font-weight: 600;
`;

const VideoTitle = styled.h1`
  font-size: clamp(1.2rem, 4vw, 1.8rem);
  font-weight: 700;
  color: #f0f0f0;
  line-height: 1.3;
  text-shadow: 0 2px 12px rgba(91, 156, 246, 0.15);
`;

const DurationSelector = styled.div`
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-bottom: 28px;
  flex-wrap: wrap;
  animation: ${fadeIn} 0.5s ease 0.05s both;
`;

const DurationLabel = styled.span`
  font-size: 0.75rem;
  color: #666;
  align-self: center;
  margin-right: 4px;
`;

const DurationButton = styled.button<{ $active: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 16px 5px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, box-shadow 0.15s;
  border: 1px solid ${({ $active }) => ($active ? '#3a7bd5' : '#2a2a4a')};
  background: ${({ $active }) => ($active ? '#3a7bd5' : 'transparent')};
  color: ${({ $active }) => ($active ? '#fff' : '#888')};

  &:hover {
    background: ${({ $active }) => ($active ? '#2e6ac0' : '#1e1e3a')};
    color: #fff;
    border-color: #3a7bd5;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const DurationHint = styled.span`
  font-size: 0.65rem;
  font-weight: 400;
  opacity: 0.75;
  line-height: 1;
`;

const Content = styled.section`
  width: 100%;
  max-width: 760px;
  display: flex;
  flex-direction: column;
  gap: 28px;
  animation: ${fadeIn} 0.5s ease 0.1s both;
`;

const TimeBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: #888;
`;

const TimeRange = styled.span`
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  color: #5b9cf6;
  font-weight: 600;
`;

const Dot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #5b9cf6;
  display: inline-block;
  animation: ${keyframes`
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  `} 1.5s infinite;
`;

const Spinner = styled.div`
  width: 48px;
  height: 48px;
  border: 3px solid #1a1a3e;
  border-top-color: #5b9cf6;
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
  margin: 80px auto;
`;

const ErrorBox = styled.div`
  background: rgba(244, 67, 54, 0.1);
  border: 1px solid rgba(244, 67, 54, 0.3);
  border-radius: 10px;
  padding: 20px;
  color: #e57373;
  text-align: center;
  max-width: 760px;
  width: 100%;
`;

const RetryButton = styled.button`
  margin-top: 12px;
  padding: 10px 20px;
  background: #3a7bd5;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  &:hover { background: #2e6ac0; }
`;

const DURATION_OPTIONS: { value: ClipDuration; label: string; hint: string }[] = [
  { value: 'short-phrase', label: 'Short phrase', hint: '≤ 4 words' },
  { value: 'phrase',       label: '1 phrase',     hint: '1 entry'   },
  { value: '3s',           label: '3 seconds',    hint: '~3 s'      },
  { value: '5s',           label: '5 seconds',    hint: '~5 s'      },
];

const DURATION_LABEL: Record<ClipDuration, string> = {
  'short-phrase': 'Short phrase (≤ 4 words)',
  phrase: '1-phrase clip',
  '3s': '3-second clip',
  '5s': '5-second clip',
};

export default function Home() {
  const [video, setVideo] = useState<VideoSegment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<ClipDuration>('5s');
  const [fetchKey, setFetchKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/video?duration=${duration}`);
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.error ?? 'Failed to load video');
        }
        const data: VideoSegment = await res.json();
        if (!cancelled) setVideo(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [duration, fetchKey]);

  const fetchVideo = useCallback(() => setFetchKey(k => k + 1), []);

  const handleDurationChange = (d: ClipDuration) => {
    setDuration(d);
  };

  return (
    <Page>
      <Header>
        <AppTitle>Listening Practice</AppTitle>
        {video && !isLoading && (
          <VideoTitle>{video.title}</VideoTitle>
        )}
        {isLoading && (
          <VideoTitle style={{ color: '#555' }}>Finding a video for you…</VideoTitle>
        )}
      </Header>

      <DurationSelector>
        <DurationLabel>Clip length:</DurationLabel>
        {DURATION_OPTIONS.map(opt => (
          <DurationButton
            key={opt.value}
            $active={duration === opt.value}
            onClick={() => handleDurationChange(opt.value)}
            disabled={isLoading}
          >
            {opt.label}
            <DurationHint>{opt.hint}</DurationHint>
          </DurationButton>
        ))}
      </DurationSelector>

      {isLoading && <Spinner />}

      {error && (
        <ErrorBox>
          <p>{error}</p>
          <RetryButton onClick={() => fetchVideo()}>Try Again</RetryButton>
        </ErrorBox>
      )}

      {video && !isLoading && (
        <Content>
          <div>
            <TimeBadge>
              <Dot />
              {DURATION_LABEL[duration]} · <TimeRange>{formatTime(video.startTime)} – {formatTime(video.endTime)}</TimeRange>
            </TimeBadge>
            <div style={{ marginTop: 10 }}>
              <VideoPlayer
                videoId={video.videoId}
                startTime={video.startTime}
                endTime={video.endTime}
                startTimeMs={video.startTimeMs}
                endTimeMs={video.endTimeMs}
              />
            </div>
          </div>

          <AnswerInput
            expectedText={video.expectedText}
            onNewVideo={() => fetchVideo()}
            isLoading={isLoading}
          />
        </Content>
      )}
    </Page>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
