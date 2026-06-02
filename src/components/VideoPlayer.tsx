'use client';

import { useEffect, useRef } from 'react';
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
  startTime: number;    // integer seconds, used as URL hint
  endTime: number;
  startTimeMs: number;  // used for precise seekTo
  endTimeMs: number;    // used for precise polling stop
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
  padding-top: 56.25%; /* 16:9 */
  border-radius: 12px;
  overflow: hidden;
  background: #000;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
`;

export default function VideoPlayer({ videoId, startTime, startTimeMs, endTimeMs, onEnded }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    let destroyed = false;

    loadYTApi().then(() => {
      if (destroyed || !containerRef.current) return;

      const player = new window.YT.Player(containerRef.current, {
        videoId,
        playerVars: {
          autoplay: 1,
          start: startTime,
          cc_load_policy: 0,
          rel: 0,
          modestbranding: 1,
        },
        events: {
          onReady(event) {
            if (destroyed) return;
            event.target.seekTo(startTimeMs / 1000, true);
            event.target.playVideo();
            interval = setInterval(() => {
              if (event.target.getCurrentTime() >= endTimeMs / 1000) {
                event.target.pauseVideo();
                clearInterval(interval!);
                interval = null;
                if (!destroyed) onEnded?.();
              }
            }, 50);
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      destroyed = true;
      if (interval) clearInterval(interval);
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId, startTime, startTimeMs, endTimeMs, onEnded]);

  return (
    <Wrapper>
      <div
        ref={containerRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
    </Wrapper>
  );
}
