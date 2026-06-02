'use client';

import { useEffect, useRef, useCallback } from 'react';
import styled from 'styled-components';

declare global {
  interface Window {
    YT: {
      Player: new (el: HTMLElement, opts: YTOptions) => YTPlayer;
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
  getCurrentTime(): number;
}

interface YTOptions {
  videoId: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: { target: YTPlayer }) => void;
  };
}

interface VideoPlayerProps {
  videoId: string;
  startTime: number;    // integer seconds, URL hint for initial load position
  endTime: number;
  startTimeMs: number;  // precise seek target (ms)
  endTimeMs: number;    // precise stop target (ms)
  onEnded?: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYTApi(): Promise<void> {
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise(resolve => {
    if (typeof window !== 'undefined' && window.YT?.Player) { resolve(); return; }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });
  return ytApiPromise;
}

const Wrapper = styled.div`
  position: relative;
  width: 100%;
  padding-top: 56.25%;
  border-radius: 12px;
  overflow: hidden;
  background: #000;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
`;

const ReplayButton = styled.button`
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 18px;
  background: transparent;
  border: 1px solid #2a2a4a;
  border-radius: 20px;
  color: #888;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;

  &:hover {
    background: #1e1e3a;
    color: #fff;
    border-color: #3a7bd5;
  }

  &:active {
    background: #2a3a5a;
  }
`;

const ReplayIcon = styled.span`
  font-size: 1rem;
  line-height: 1;
`;

export default function VideoPlayer({ videoId, startTime, startTimeMs, endTimeMs, onEnded }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stable ref so the replay button always uses the latest startTimeMs/endTimeMs
  const playSegmentRef = useRef<() => void>(() => {});

  useEffect(() => {
    playSegmentRef.current = () => {
      const player = playerRef.current;
      if (!player) return;
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      player.seekTo(startTimeMs / 1000, true);
      player.playVideo();
      intervalRef.current = setInterval(() => {
        if (!playerRef.current) return;
        if (playerRef.current.getCurrentTime() >= endTimeMs / 1000) {
          playerRef.current.pauseVideo();
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
          onEnded?.();
        }
      }, 50);
    };
  }, [startTimeMs, endTimeMs, onEnded]);

  useEffect(() => {
    let destroyed = false;
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }

    loadYTApi().then(() => {
      if (destroyed || !containerRef.current) return;
      const player = new window.YT.Player(containerRef.current, {
        videoId,
        playerVars: { autoplay: 1, start: startTime, cc_load_policy: 0, rel: 0, modestbranding: 1 },
        events: {
          onReady() {
            if (!destroyed) playSegmentRef.current();
          },
        },
      });
      playerRef.current = player;
    });

    return () => {
      destroyed = true;
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId, startTime]);

  const handleReplay = useCallback(() => {
    playSegmentRef.current();
  }, []);

  return (
    <div>
      <Wrapper>
        <div
          ref={containerRef}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      </Wrapper>
      <ReplayButton onClick={handleReplay}>
        <ReplayIcon>↺</ReplayIcon>
        Replay
      </ReplayButton>
    </div>
  );
}
