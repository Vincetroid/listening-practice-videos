'use client';

import { useState, useCallback, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import VideoPlayer from '@/components/VideoPlayer';
import AnswerInput from '@/components/AnswerInput';
import { VideoSegment } from '@/lib/youtube';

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
  margin-bottom: 32px;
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

export default function Home() {
  const [video, setVideo] = useState<VideoSegment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVideo = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/video');
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to load video');
      }
      const data: VideoSegment = await res.json();
      setVideo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideo();
  }, [fetchVideo]);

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

      {isLoading && <Spinner />}

      {error && (
        <ErrorBox>
          <p>{error}</p>
          <RetryButton onClick={fetchVideo}>Try Again</RetryButton>
        </ErrorBox>
      )}

      {video && !isLoading && (
        <Content>
          <div>
            <TimeBadge>
              <Dot />
              5-second clip · {formatTime(video.startTime)} – {formatTime(video.endTime)}
            </TimeBadge>
            <div style={{ marginTop: 10 }}>
              <VideoPlayer
                videoId={video.videoId}
                startTime={video.startTime}
                endTime={video.endTime}
              />
            </div>
          </div>

          <AnswerInput
            expectedText={video.expectedText}
            onNewVideo={fetchVideo}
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
