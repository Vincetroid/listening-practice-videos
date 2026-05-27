'use client';

import { useEffect, useRef } from 'react';
import styled from 'styled-components';

interface VideoPlayerProps {
  videoId: string;
  startTime: number;
  endTime: number;
  onEnded?: () => void;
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

const IFrame = styled.iframe`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: none;
`;

export default function VideoPlayer({ videoId, startTime, endTime, onEnded }: VideoPlayerProps) {
  const playerRef = useRef<HTMLIFrameElement>(null);

  const src = `https://www.youtube-nocookie.com/embed/${videoId}?start=${startTime}&end=${endTime}&autoplay=1&cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0&modestbranding=1&enablejsapi=1`;

  useEffect(() => {
    const duration = (endTime - startTime) * 1000;
    if (duration <= 0) return;
    const timer = setTimeout(() => {
      onEnded?.();
    }, duration + 500);
    return () => clearTimeout(timer);
  }, [videoId, startTime, endTime, onEnded]);

  return (
    <Wrapper>
      <IFrame
        ref={playerRef}
        src={src}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title="YouTube video player"
      />
    </Wrapper>
  );
}
