'use client';

import { useState, KeyboardEvent, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { compareTexts, ComparisonResult, WordResult } from '@/lib/compare';

interface AnswerInputProps {
  expectedText: string;
  onNewVideo: () => void;
  isLoading: boolean;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
`;

const Input = styled.input<{ $submitted: boolean }>`
  width: 100%;
  padding: 14px 18px;
  font-size: 1rem;
  border-radius: 10px;
  border: 2px solid ${({ $submitted }) => ($submitted ? '#444' : '#3a7bd5')};
  background: #1a1a2e;
  color: #e0e0e0;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;

  &:focus {
    border-color: #5b9cf6;
    box-shadow: 0 0 0 3px rgba(91, 156, 246, 0.2);
  }

  &::placeholder {
    color: #666;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const ResultCard = styled.div<{ $score: number }>`
  background: #1a1a2e;
  border-radius: 10px;
  padding: 20px;
  border-left: 4px solid ${({ $score }) =>
    $score >= 80 ? '#4caf50' : $score >= 50 ? '#ff9800' : '#f44336'};
`;

const ScoreLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
`;

const ScoreBadge = styled.span<{ $score: number }>`
  font-size: 1.5rem;
  font-weight: 700;
  color: ${({ $score }) =>
    $score >= 80 ? '#4caf50' : $score >= 50 ? '#ff9800' : '#f44336'};
`;

const Message = styled.p`
  font-size: 0.9rem;
  color: #aaa;
  margin: 0;
`;

const WordsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
`;

const Word = styled.span<{ $status: WordResult['status'] }>`
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.95rem;
  font-weight: 500;
  background: ${({ $status }) => {
    if ($status === 'correct') return 'rgba(76, 175, 80, 0.2)';
    if ($status === 'close') return 'rgba(255, 152, 0, 0.2)';
    if ($status === 'wrong') return 'rgba(244, 67, 54, 0.2)';
    return 'rgba(150, 150, 150, 0.15)';
  }};
  color: ${({ $status }) => {
    if ($status === 'correct') return '#81c784';
    if ($status === 'close') return '#ffb74d';
    if ($status === 'wrong') return '#e57373';
    return '#888';
  }};
  border: 1px solid ${({ $status }) => {
    if ($status === 'correct') return 'rgba(76, 175, 80, 0.4)';
    if ($status === 'close') return 'rgba(255, 152, 0, 0.4)';
    if ($status === 'wrong') return 'rgba(244, 67, 54, 0.4)';
    return 'rgba(150, 150, 150, 0.3)';
  }};
`;

const Legend = styled.div`
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 8px;
`;

const LegendItem = styled.span<{ $color: string }>`
  font-size: 0.75rem;
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  gap: 4px;

  &::before {
    content: '●';
  }
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const Button = styled.button<{ $variant?: 'secondary' }>`
  padding: 12px 24px;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s, box-shadow 0.2s;
  border: none;

  background: ${({ $variant }) => ($variant === 'secondary' ? '#2a2a4a' : '#3a7bd5')};
  color: ${({ $variant }) => ($variant === 'secondary' ? '#aaa' : '#fff')};

  &:hover {
    background: ${({ $variant }) => ($variant === 'secondary' ? '#333360' : '#2e6ac0')};
    box-shadow: 0 4px 12px rgba(58, 123, 213, 0.3);
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
`;

const HintText = styled.p`
  font-size: 0.8rem;
  color: #666;
  margin: 0;
  text-align: center;
`;

export default function AnswerInput({ expectedText, onNewVideo, isLoading }: AnswerInputProps) {
  const [value, setValue] = useState('');
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue('');
    setResult(null);
    setTimeout(() => inputRef.current?.focus(), 300);
  }, [expectedText]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && value.trim() && !result) {
      const comparison = compareTexts(value.trim(), expectedText);
      setResult(comparison);
    }
  };

  const handleRetry = () => {
    setValue('');
    setResult(null);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  return (
    <Container>
      <Input
        ref={inputRef}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type here what you heard from the video"
        disabled={!!result || isLoading}
        $submitted={!!result}
        autoComplete="off"
        spellCheck={false}
      />

      {!result && (
        <HintText>Press Enter to submit your answer</HintText>
      )}

      {result && (
        <ResultCard $score={result.score}>
          <ScoreLine>
            <Message>{result.message}</Message>
            <ScoreBadge $score={result.score}>{result.score}%</ScoreBadge>
          </ScoreLine>

          <WordsRow>
            {result.wordResults.map((w, i) => (
              <Word key={i} $status={w.status}>{w.word}</Word>
            ))}
          </WordsRow>

          <Legend>
            <LegendItem $color="#81c784">Correct</LegendItem>
            <LegendItem $color="#ffb74d">Close</LegendItem>
            <LegendItem $color="#e57373">Wrong</LegendItem>
            <LegendItem $color="#888">Missing</LegendItem>
          </Legend>
        </ResultCard>
      )}

      <ButtonRow>
        {result && (
          <Button $variant="secondary" onClick={handleRetry}>
            Try Again
          </Button>
        )}
        <Button onClick={onNewVideo} disabled={isLoading}>
          {isLoading ? 'Loading...' : 'New Video'}
        </Button>
      </ButtonRow>
    </Container>
  );
}
