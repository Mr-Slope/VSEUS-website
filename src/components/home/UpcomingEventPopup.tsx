'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarTile } from '@/components/ui/CalendarTile';
import { getUpcomingEvents } from '@/lib/events';
import type { Event } from '@/types/event';

/**
 * A small notification-style card that slides in from the top-right corner of
 * the home page. It reminds visitors of the next upcoming event, notes how many
 * more are on the calendar, and sends people to /events. It sits above the page
 * with no backdrop and no scroll lock, so the home page stays visible and
 * usable while the card is open.
 *
 * "Next" is worked out from getUpcomingEvents() in src/lib/events.ts: the
 * first event whose date is today or later, ordered ascending. Dates are
 * 'YYYY-MM-DD' strings, so a plain string compare sorts them correctly and
 * sidesteps the UTC-parsing shift that bites `new Date('2026-09-20')`.
 *
 * It shows once per browser session (sessionStorage), keyed by event id, so a
 * visitor who dismisses it isn't nagged on every home-page visit, but a new
 * next event brings it back.
 */

const DISMISS_KEY_PREFIX = 'vseus:event-popup-dismissed:';
const OPEN_DELAY_MS = 900;

function todayIso(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

/** Upcoming VSEUS events (today or later), soonest first. Club and partner events are left out. */
function upcomingEvents(): Event[] {
  return getUpcomingEvents()
    .filter((e) => !e.club && !e.partner)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** `new Date('2026-09-20')` parses as UTC midnight; the local-midnight time avoids the day shift. */
function toLocalDate(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`);
}

function formatFullDate(dateStr: string) {
  return toLocalDate(dateStr).toLocaleDateString('en-CA', {
    weekday: 'short',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function daysUntil(dateStr: string) {
  const start = toLocalDate(todayIso()).getTime();
  const target = toLocalDate(dateStr).getTime();
  return Math.round((target - start) / 86_400_000);
}

function countdownLabel(dateStr: string) {
  const days = daysUntil(dateStr);
  if (days <= 0) return 'Happening today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

interface UpcomingEventPopupProps {
  /** Hold the popup back until this is true, e.g. while another popup is showing. */
  enabled?: boolean;
}

export function UpcomingEventPopup({ enabled = true }: UpcomingEventPopupProps = {}) {
  const [event, setEvent] = useState<Event | null>(null);
  const [moreCount, setMoreCount] = useState(0);
  const [visible, setVisible] = useState(false);

  // Pick the event and arm the open timer on the client only, so the server
  // render and the first client render match (both render nothing).
  useEffect(() => {
    if (!enabled) return;
    const upcoming = upcomingEvents();
    const next = upcoming[0];
    if (!next) return;

    try {
      if (sessionStorage.getItem(DISMISS_KEY_PREFIX + next.id) === '1') return;
    } catch {
      // Private mode or storage disabled — fall through and show it.
    }

    const timer = window.setTimeout(() => {
      setEvent(next);
      setMoreCount(upcoming.length - 1);
      // Second frame so the entrance transition has a start state to animate from.
      requestAnimationFrame(() => setVisible(true));
    }, OPEN_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [enabled]);

  // Wire up Escape to dismiss while the card is mounted. No scroll lock and no
  // focus trap: this is a non-modal notification, so the page stays in charge.
  useEffect(() => {
    if (!event) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  function close() {
    if (event) {
      try {
        sessionStorage.setItem(DISMISS_KEY_PREFIX + event.id, '1');
      } catch {
        // Nothing to do if storage is unavailable.
      }
    }
    setVisible(false);
    // Let the exit transition play before unmounting.
    window.setTimeout(() => setEvent(null), 300);
  }

  if (!event) return null;

  return (
    <div
      className={`fixed top-20 right-0 z-[70] p-4 sm:p-6 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!visible}
    >
      {/* Notification card offset below the sticky navbar. No backdrop: the home
          page stays visible and clickable behind it, so this reads as a
          notification rather than a modal that demands a response. */}
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="upcoming-event-popup-title"
        className={`relative w-[calc(100vw-2rem)] max-w-[22rem] sm:w-[22rem] bg-offwhite rounded-2xl border border-ice-400 shadow-2xl overflow-hidden transition-transform duration-300 ease-out ${
          visible ? 'translate-x-0' : 'translate-x-[calc(100%+1.5rem)]'
        }`}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="btn btn-quiet absolute top-0.5 right-2 z-10 w-7 h-7 p-0 text-midnight-700"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="bg-accent-200 px-5 py-2 flex items-center gap-2 border-b border-accent-600/25">
          <svg className="w-3.5 h-3.5 text-accent-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.447a1 1 0 00-.363 1.118l1.287 3.958c.299.921-.755 1.688-1.539 1.118l-3.367-2.447a1 1 0 00-1.176 0l-3.367 2.447c-.784.57-1.838-.197-1.539-1.118l1.287-3.958a1 1 0 00-.363-1.118L2.062 9.385c-.783-.57-.38-1.81.588-1.81h4.163a1 1 0 00.95-.69l1.286-3.958z" />
          </svg>
          <span className="font-display text-midnight text-[11px] font-bold uppercase tracking-[0.2em]">
            Coming Up Next
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-4 mb-4">
            <CalendarTile date={event.date} variant="compact" />
            <div className="min-w-0 pt-0.5">
              <span className="font-display text-xs font-semibold bg-ice text-midnight px-2.5 py-0.5 rounded-full">
                {countdownLabel(event.date)}
              </span>
              <h2
                id="upcoming-event-popup-title"
                className="font-bold text-lg text-midnight mt-2 leading-snug"
              >
                {event.title}
              </h2>
            </div>
          </div>

          {/* Same category and price chips as the event's card on /events. */}
          <div className="flex items-center gap-2 mb-3">
            <span className="font-display text-xs font-semibold bg-ice text-midnight px-2.5 py-0.5 rounded-full">
              {event.category}
            </span>
            {event.isPaid ? (
              <span className="font-display text-xs font-semibold text-midnight bg-accent px-2.5 py-0.5 rounded-full">
                {event.price != null ? `$${event.price}` : 'Paid'}
              </span>
            ) : (
              <span className="font-display text-xs font-semibold text-midnight bg-ice-200 border border-ice-400 px-2.5 py-0.5 rounded-full">
                Free
              </span>
            )}
          </div>

          <p className="text-sm text-muted mb-4 line-clamp-3">{event.description}</p>

          <div className="space-y-1.5 text-xs text-muted mb-5">
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 flex-shrink-0 text-midnight-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 22a10 10 0 100-20 10 10 0 000 20z" />
              </svg>
              {formatFullDate(event.date)} · {event.time}
            </div>
            <div className="flex items-start gap-1.5">
              <svg className="w-3.5 h-3.5 flex-shrink-0 text-midnight-700 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              {event.location}
            </div>
          </div>

          {/* With a registration link, lead with the same ticket button the
              /events card shows; otherwise send people to the events page. */}
          <div className="flex flex-col sm:flex-row gap-2">
            {event.registrationUrl ? (
              <>
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={close}
                  className="btn btn-solid flex-1 flex justify-center gap-1.5 text-sm px-6 py-3"
                >
                  {event.isPaid ? 'Get Tickets' : 'Register'}
                  <svg className="w-3.5 h-3.5 btn-arrow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </a>
                <Link
                  href="/events"
                  onClick={close}
                  className="btn btn-quiet text-sm px-4 py-3"
                >
                  All Events
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/events"
                  onClick={close}
                  className="btn btn-solid flex-1 flex justify-center gap-1.5 text-sm px-6 py-3"
                >
                  Go to Events
                  <svg className="w-3.5 h-3.5 btn-arrow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <button
                  type="button"
                  onClick={close}
                  className="btn btn-quiet text-sm px-4 py-3"
                >
                  Not now
                </button>
              </>
            )}
          </div>

          {moreCount > 0 && (
            <p className="mt-3 text-center text-[11px] font-medium text-muted/75">
              Plus {moreCount} more upcoming {moreCount === 1 ? 'event' : 'events'} on the events page
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
