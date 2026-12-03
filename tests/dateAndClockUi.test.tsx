// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { GlobalTimeProvider, useGlobalTime } from '../src/context/GlobalTimeContext';

const ClockProbe: React.FC = () => {
  const { syncStatus, selectedTimeZone, time12h, time24h, timeState } = useGlobalTime();
  return (
    <div>
      <span data-testid="sync-status">{syncStatus}</span>
      <span data-testid="selected-tz">{selectedTimeZone}</span>
      <span data-testid="time-12h">{time12h}</span>
      <span data-testid="time-24h">{time24h}</span>
      <span data-testid="bs-iso">{timeState.bsDateIso}</span>
      <span data-testid="ad-iso">{timeState.adDateIso}</span>
    </div>
  );
};

describe('GlobalTimeProvider Autonomous Offline Clock', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T10:15:30.000Z')); // 16:00:30 in Asia/Kathmandu
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('boots immediately as synchronized with Asia/Kathmandu default without waiting on fetch', () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error('Offline'));
    global.fetch = fetchSpy as any;

    render(
      <GlobalTimeProvider>
        <ClockProbe />
      </GlobalTimeProvider>
    );

    expect(screen.getByTestId('sync-status')).toHaveTextContent('synchronized');
    expect(screen.getByTestId('selected-tz')).toHaveTextContent('Asia/Kathmandu');
    expect(screen.getByTestId('ad-iso')).toHaveTextContent('2026-12-03');
    expect(screen.getByTestId('bs-iso')).toHaveTextContent('2083-08-17');
    expect(screen.getByTestId('time-24h')).toHaveTextContent('16:00:30');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('ticks continuously every second using device clock', () => {
    render(
      <GlobalTimeProvider>
        <ClockProbe />
      </GlobalTimeProvider>
    );

    expect(screen.getByTestId('time-24h')).toHaveTextContent('16:00:30');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('time-24h')).toHaveTextContent('16:00:31');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByTestId('time-24h')).toHaveTextContent('16:00:34');
  });
});
