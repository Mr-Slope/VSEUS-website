'use client';

import React, { useEffect, useState } from 'react';
import { SALE, SHOP_URL } from '@/lib/merch';

/**
 * A notification-style card that slides in from the top-right of /merch and
 * the home page to feature the current sale (SALE in src/lib/merch.ts). It mirrors the home
 * page's UpcomingEventPopup: no backdrop, no scroll lock, Escape closes it,
 * and a dismissal is remembered for the browser session, keyed by sale id.
 */

const DISMISS_KEY_PREFIX = 'vseus:merch-sale-popup-dismissed:';
const OPEN_DELAY_MS = 900;

interface MerchSalePopupProps {
  /**
   * Called once the popup is out of the way: after it closes, or straight away
   * when there is no sale or it was already dismissed. The home page uses this
   * to show its event popup next, so the two cards never overlap.
   */
  onDone?: () => void;
}

export function MerchSalePopup({ onDone }: MerchSalePopupProps = {}) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  // Arm the open timer on the client only, so server and first client render match.
  useEffect(() => {
    if (!SALE) {
      onDone?.();
      return;
    }

    try {
      if (sessionStorage.getItem(DISMISS_KEY_PREFIX + SALE.id) === '1') {
        onDone?.();
        return;
      }
    } catch {
      // Private mode or storage disabled: fall through and show it.
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
      // Second frame so the entrance transition has a start state to animate from.
      requestAnimationFrame(() => setVisible(true));
    }, OPEN_DELAY_MS);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    if (SALE) {
      try {
        sessionStorage.setItem(DISMISS_KEY_PREFIX + SALE.id, '1');
      } catch {
        // Nothing to do if storage is unavailable.
      }
    }
    setVisible(false);
    // Let the exit transition play before unmounting.
    window.setTimeout(() => {
      setOpen(false);
      onDone?.();
    }, 300);
  }

  async function copyCode() {
    if (!SALE) return;
    try {
      await navigator.clipboard.writeText(SALE.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code is still visible to type in by hand.
    }
  }

  if (!SALE || !open) return null;

  return (
    <div
      className={`fixed top-20 right-0 z-[70] p-4 sm:p-6 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="merch-sale-popup-title"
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
          <svg className="w-3.5 h-3.5 text-accent-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
          </svg>
          <span className="font-display text-midnight text-[11px] font-bold uppercase tracking-[0.2em]">
            Limited Time
          </span>
        </div>

        <div className="p-6">
          <p className="font-display text-5xl font-black text-midnight leading-none mb-2">
            {SALE.percentOff}% off
          </p>
          <h2 id="merch-sale-popup-title" className="font-bold text-lg text-midnight leading-snug mb-3">
            Black Friday and holiday merch sale
          </h2>
          <p className="text-sm text-muted mb-2">
            Get T-shirts, crewnecks and bundles at {SALE.percentOff}% off everything.
          </p>
          <p className="text-sm text-muted mb-5">
            Rep the Society this holiday season, or gift it to a friend.
          </p>

          {/* Discount code, highlighted and copyable. */}
          <div className="mb-5">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-midnight-700 mb-1.5">
              Discount code
            </p>
            <button
              type="button"
              onClick={copyCode}
              className="w-full flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-accent-600 bg-accent px-4 py-3 text-midnight transition-colors hover:bg-accent-200"
              aria-label={`Copy discount code ${SALE.code}`}
            >
              <span className="font-display text-2xl font-black tracking-[0.15em]">{SALE.code}</span>
              <span className="font-display text-xs font-bold uppercase tracking-wider" aria-live="polite">
                {copied ? 'Copied!' : 'Copy'}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={SHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
              className="btn btn-solid flex-1 flex justify-center gap-1.5 text-sm px-6 py-3"
            >
              Shop the Sale
              <svg className="w-3.5 h-3.5 btn-arrow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </a>
            <button type="button" onClick={close} className="btn btn-quiet text-sm px-4 py-3">
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
