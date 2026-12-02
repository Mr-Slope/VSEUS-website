'use client';

import React, { useState } from 'react';
import { MerchSalePopup } from '@/components/merch/MerchSalePopup';
import { UpcomingEventPopup } from '@/components/home/UpcomingEventPopup';

/**
 * The home page's popups, shown one at a time since both sit in the top-right
 * corner: the merch sale first, then the upcoming event once the sale card is
 * closed (or right away when there is no sale or it was already dismissed).
 */
export function HomePopups() {
  const [saleDone, setSaleDone] = useState(false);

  return (
    <>
      <MerchSalePopup onDone={() => setSaleDone(true)} />
      <UpcomingEventPopup enabled={saleDone} />
    </>
  );
}
