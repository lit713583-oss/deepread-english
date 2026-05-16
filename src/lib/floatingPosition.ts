export type FloatingRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export type FloatingBounds = {
  top: number;
  left: number;
  right: number;
  bottom: number;
};

const CHROME_SELECTORS = [
  '[data-app-topbar]',
  '[data-reader-article-heading]',
  '[data-reader-sidebar-header]',
  '[data-reader-tools-header]',
];

function rectFromDomRect(rect: DOMRect): FloatingRect {
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

function rectBottom(rect: FloatingRect) {
  return rect.top + rect.height;
}

function rectRight(rect: FloatingRect) {
  return rect.left + rect.width;
}

function hasVisibleArea(rect: FloatingRect) {
  return rect.width > 0 && rect.height > 0 && rectBottom(rect) > 0 && rect.top < window.innerHeight && rectRight(rect) > 0 && rect.left < window.innerWidth;
}

export function rectsIntersect(a: FloatingRect, b: FloatingRect) {
  return !(rectRight(a) <= b.left || a.left >= rectRight(b) || rectBottom(a) <= b.top || a.top >= rectBottom(b));
}

/** Nudge a floating layout to avoid overlapping a target rect, staying as close as possible. */
export function nudgeToAvoidCollision(
  layout: FloatingRect,
  avoidRect: FloatingRect,
  safeBounds: FloatingBounds,
  gap = 12,
): FloatingRect {
  if (!rectsIntersect(layout, avoidRect)) {
    return layout;
  }

  const { width, height } = layout;
  const candidates: Array<{ left: number; top: number }> = [
    // Below the avoid rect (same horizontal position)
    { left: layout.left, top: avoidRect.top + avoidRect.height + gap },
    // Above the avoid rect
    { left: layout.left, top: avoidRect.top - height - gap },
    // Right of the avoid rect
    { left: avoidRect.left + avoidRect.width + gap, top: layout.top },
    // Left of the avoid rect
    { left: avoidRect.left - width - gap, top: layout.top },
  ];

  for (const candidate of candidates) {
    const clamped = clampFloatingLayout({ ...candidate, width, height }, { bounds: safeBounds });
    if (!rectsIntersect(clamped, avoidRect)) {
      return clamped;
    }
  }

  // Fallback: clamp to bounds even if it still overlaps
  return clampFloatingLayout({ ...layout }, { bounds: safeBounds });
}

export function intersectsAny(candidate: FloatingRect, rects: FloatingRect[]): boolean {
  return rects.some((r) => rectsIntersect(candidate, r));
}

function horizontallyIntersects(a: FloatingRect, b: FloatingRect) {
  return rectRight(a) > b.left && a.left < rectRight(b);
}

export function readProtectedChromeRects(): FloatingRect[] {
  if (typeof window === 'undefined') {
    return [];
  }

  return CHROME_SELECTORS.flatMap((selector) => {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) {
      return [];
    }
    const rect = rectFromDomRect(element.getBoundingClientRect());
    return hasVisibleArea(rect) ? [rect] : [];
  });
}

export function getFloatingBounds(element?: HTMLElement | null, pad = 8): FloatingBounds {
  if (typeof window === 'undefined') {
    return { top: pad, left: pad, right: 1024 - pad, bottom: 768 - pad };
  }

  const viewportBounds = {
    top: pad,
    left: pad,
    right: Math.max(pad, window.innerWidth - pad),
    bottom: Math.max(pad, window.innerHeight - pad),
  };

  if (!element) {
    return viewportBounds;
  }

  const rect = rectFromDomRect(element.getBoundingClientRect());
  if (!hasVisibleArea(rect)) {
    return viewportBounds;
  }

  return {
    top: Math.max(viewportBounds.top, rect.top + pad),
    left: Math.max(viewportBounds.left, rect.left + pad),
    right: Math.min(viewportBounds.right, rectRight(rect) - pad),
    bottom: Math.min(viewportBounds.bottom, rectBottom(rect) - pad),
  };
}

function topFloorForProtectedChrome(left: number, width: number, baseTop: number, protectedRects: FloatingRect[], gap: number) {
  const probe = { top: 0, left, width, height: 1 };
  return protectedRects.reduce((safeTop, rect) => {
    if (!horizontallyIntersects(probe, rect)) {
      return safeTop;
    }
    return Math.max(safeTop, rectBottom(rect) + gap);
  }, baseTop);
}

export function clampFloatingLayout(
  layout: FloatingRect,
  options: {
    bounds?: FloatingBounds;
    protectedRects?: FloatingRect[];
    gap?: number;
  } = {},
): FloatingRect {
  if (typeof window === 'undefined') {
    return layout;
  }

  const gap = options.gap ?? 8;
  const protectedRects = options.protectedRects ?? readProtectedChromeRects();
  const bounds = options.bounds ?? getFloatingBounds(null, gap);
  const maxLeft = Math.max(bounds.left, bounds.right - layout.width);
  const left = Math.max(bounds.left, Math.min(layout.left, maxLeft));
  const baseTop = topFloorForProtectedChrome(left, layout.width, bounds.top, protectedRects, gap);
  const maxTop = Math.max(baseTop, bounds.bottom - layout.height);
  const top = Math.max(baseTop, Math.min(layout.top, maxTop));

  return { ...layout, left, top };
}

export function getSafeArea(pad = 8): FloatingBounds {
  if (typeof window === 'undefined') {
    return { top: pad, left: pad, right: 1024 - pad, bottom: 768 - pad };
  }

  const chromeRects = readProtectedChromeRects();
  let safeTop = pad;

  // 基础安全区：避开顶栏
  chromeRects.forEach((rect) => {
    if (rect.top < 50) { // 假设顶栏在顶部
      safeTop = Math.max(safeTop, rectBottom(rect) + pad);
    }
  });

  return {
    top: safeTop,
    left: pad,
    right: Math.max(pad, window.innerWidth - pad),
    bottom: Math.max(pad, window.innerHeight - 12),
  };
}

export function resolveDockPosition(opts: {
  anchorRect?: FloatingRect | null;
  floatingSize: Pick<FloatingRect, 'width' | 'height'>;
  bounds?: FloatingBounds;
  protectedRects?: FloatingRect[];
  avoidRects?: FloatingRect[];
  gap?: number;
  lastStablePosition?: FloatingRect | null;
}): FloatingRect {
  // Hard-constraint dock positioning: dock must NEVER overlap the active sentence text.
  // Prefers below active sentence; if impossible, goes above or to a safe boundary.
  const {
    anchorRect,
    floatingSize,
    bounds,
    protectedRects,
    avoidRects = [],
    gap = 12,
    lastStablePosition,
  } = opts;

  const chromeRects = protectedRects ?? readProtectedChromeRects();
  const safeBounds = bounds ?? getSafeArea(8);
  const width = floatingSize.width;
  const height = floatingSize.height;
  const anchorVisible = anchorRect ? hasVisibleArea(anchorRect) : false;
  const PAD = 12; // harder padding around sentence text

  if (!anchorVisible) {
    if (lastStablePosition) {
      return clampFloatingLayout(lastStablePosition, { bounds: safeBounds, protectedRects: chromeRects });
    }
    const centerTop = Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2);
    const centerLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);
    return clampFloatingLayout({ left: centerLeft, top: centerTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
  }

  const anchorMidX = anchorRect!.left + anchorRect!.width / 2;
  const safeLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);

  // Padded anchor rect as the primary "do not cover" zone
  const anchorPadded: FloatingRect = {
    top: anchorRect!.top - PAD,
    left: anchorRect!.left - PAD,
    width: anchorRect!.width + PAD * 2,
    height: anchorRect!.height + PAD * 2,
  };

  // Priority 1: Below the active sentence (absolute first choice)
  const belowCentered = clampFloatingLayout(
    { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(belowCentered, anchorPadded) && !intersectsAny(belowCentered, avoidRects)) {
    return belowCentered;
  }

  // Priority 2: Below, left-aligned
  const belowLeft = clampFloatingLayout(
    { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(belowLeft, anchorPadded) && !intersectsAny(belowLeft, avoidRects)) {
    return belowLeft;
  }

  // Priority 3: Above the active sentence
  const aboveCentered = clampFloatingLayout(
    { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(aboveCentered, anchorPadded) && !intersectsAny(aboveCentered, avoidRects)) {
    return aboveCentered;
  }

  // Priority 4: Above, left-aligned
  const aboveLeft = clampFloatingLayout(
    { left: anchorRect!.left, top: anchorRect!.top - height - gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(aboveLeft, anchorPadded) && !intersectsAny(aboveLeft, avoidRects)) {
    return aboveLeft;
  }

  // Priority 5: Bottom safe area (fixed dock at reader bottom)
  const bottomDock = clampFloatingLayout(
    { left: anchorMidX - width / 2, top: safeBounds.bottom - height - gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!intersectsAny(bottomDock, avoidRects)) {
    return bottomDock;
  }

  // Priority 6: Bottom, left-aligned
  const bottomLeft = clampFloatingLayout(
    { left: anchorRect!.left, top: safeBounds.bottom - height - gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!intersectsAny(bottomLeft, avoidRects)) {
    return bottomLeft;
  }

  // Priority 7: Top of safe area (must be below article heading)
  const topSafe = clampFloatingLayout(
    { left: safeLeft, top: safeBounds.top + gap, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!intersectsAny(topSafe, avoidRects) && !rectsIntersect(topSafe, anchorPadded)) {
    return topSafe;
  }
  // Nudge downward step by step until a safe position is found
  const maxOffset = safeBounds.bottom - safeBounds.top - height;
  const step = 8;
  for (let offset = gap + step; offset < maxOffset; offset += step) {
    const nudged = clampFloatingLayout(
      { left: safeLeft, top: safeBounds.top + offset, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!intersectsAny(nudged, avoidRects) && !rectsIntersect(nudged, anchorPadded)) {
      return nudged;
    }
  }
  return topSafe;
}

export function resolveFloatingPosition({
  anchorRect,
  floatingSize,
  bounds,
  protectedRects,
  avoidRects = [],
  gap = 12,
  lastStablePosition,
  readerBodyBounds,
}: {
  anchorRect?: FloatingRect | null;
  floatingSize: Pick<FloatingRect, 'width' | 'height'>;
  bounds?: FloatingBounds;
  protectedRects?: FloatingRect[];
  avoidRects?: FloatingRect[];
  gap?: number;
  lastStablePosition?: FloatingRect | null;
  /** The reading area bounds; used for three-zone horizontal placement strategy. */
  readerBodyBounds?: FloatingBounds | null;
}): FloatingRect {
  const chromeRects = protectedRects ?? readProtectedChromeRects();
  const safeBounds = bounds ?? getSafeArea(8);
  const width = floatingSize.width;
  const height = floatingSize.height;
  const anchorVisible = anchorRect ? hasVisibleArea(anchorRect) : false;
  const PAD = 20;

  if (!anchorVisible) {
    if (lastStablePosition) {
      return clampFloatingLayout(lastStablePosition, { bounds: safeBounds, protectedRects: chromeRects });
    }
    const fallbackLeft = Math.max(safeBounds.left, safeBounds.right - width - gap);
    const fallbackTop = Math.max(safeBounds.top, safeBounds.bottom - height - gap);
    return clampFloatingLayout({ left: fallbackLeft, top: fallbackTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
  }

  const anchorMidX = anchorRect!.left + anchorRect!.width / 2;
  const anchorMidY = anchorRect!.top + anchorRect!.height / 2;
  const anchorCenterX = anchorRect!.left + anchorRect!.width / 2;

  const anchorPadded: FloatingRect = {
    top: anchorRect!.top - PAD,
    left: anchorRect!.left - PAD,
    width: anchorRect!.width + PAD * 2,
    height: anchorRect!.height + PAD * 2,
  };

  // Three-zone horizontal placement using readerBodyBounds.
  // Uses the reading column's actual right edge (not viewport right) for near-right placement.
  const readerWidth = readerBodyBounds ? readerBodyBounds.right - readerBodyBounds.left : 0;
  const readerRightEdge = readerBodyBounds ? readerBodyBounds.right : safeBounds.right;
  const nearRightLeft = Math.max(safeBounds.left, readerRightEdge - width - gap);

  let zone: 'left' | 'center' | 'right' = 'left';
  if (readerBodyBounds && readerWidth > 0) {
    const ratio = (anchorCenterX - readerBodyBounds.left) / readerWidth;
    if (ratio <= 0.45) zone = 'left';
    else if (ratio <= 0.72) zone = 'center';
    else zone = 'right';
  }

  if (zone === 'left') {
    // Zone A (<45%): close-to-word placement. Prefer right-offset so word stays visible.
    const candidates: Array<{ left: number; top: number }> = [
      // Below, offset right by word-width so word is visible to the left
      { left: anchorRect!.left + anchorRect!.width * 2, top: anchorRect!.top + anchorRect!.height + gap },
      // Above, offset right
      { left: anchorRect!.left + anchorRect!.width * 2, top: anchorRect!.top - height - gap },
      // Right of anchor, vertically centered
      { left: anchorRect!.left + anchorRect!.width + gap, top: anchorMidY - height / 2 },
      // Below, centered (fallback)
      { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap },
      // Above, centered (fallback)
      { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap },
      { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap },
      { left: anchorRect!.left, top: anchorRect!.top - height - gap },
      { left: Math.max(safeBounds.left, anchorRect!.left), top: safeBounds.top + gap },
      { left: Math.max(safeBounds.left, anchorRect!.left), top: safeBounds.bottom - height - gap },
    ];
    for (const c of candidates) {
      const clamped = clampFloatingLayout({ ...c, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
      if (!rectsIntersect(clamped, anchorPadded) && !intersectsAny(clamped, avoidRects)) return clamped;
    }
    // Last resort: try below / above / left of anchor with overlap checks
    let lr = clampFloatingLayout(
      { left: anchorRect!.left + anchorRect!.width * 2, top: anchorRect!.top + anchorRect!.height + gap * 3, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
    lr = clampFloatingLayout(
      { left: anchorRect!.left, top: anchorRect!.top - height - gap * 3, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
    lr = clampFloatingLayout(
      { left: anchorRect!.left - width - gap, top: anchorMidY - height / 2, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
    return lr;
  }

  if (zone === 'center') {
    // Zone B (45%-72%): try close first. If blocked, move to near-right.
    const closeCandidates: Array<{ left: number; top: number }> = [
      // Below, offset right
      { left: anchorRect!.left + anchorRect!.width * 2, top: anchorRect!.top + anchorRect!.height + gap },
      // Above, offset right
      { left: anchorRect!.left + anchorRect!.width * 2, top: anchorRect!.top - height - gap },
      // Right of anchor
      { left: anchorRect!.left + anchorRect!.width + gap, top: anchorMidY - height / 2 },
      // Below, centered
      { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap },
      // Above, centered
      { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap },
      { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap },
      { left: anchorRect!.left, top: anchorRect!.top - height - gap },
    ];
    for (const c of closeCandidates) {
      const clamped = clampFloatingLayout({ ...c, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
      if (!rectsIntersect(clamped, anchorPadded) && !intersectsAny(clamped, avoidRects)) return clamped;
    }
    // Close didn't work — place at near-right (Reader Tools left edge area)
    const nearRightCandidates: Array<{ left: number; top: number }> = [
      { left: nearRightLeft, top: anchorRect!.top },
      { left: nearRightLeft, top: anchorMidY - height / 2 },
      { left: nearRightLeft, top: Math.max(safeBounds.top + gap, safeBounds.bottom - height - gap) },
    ];
    for (const c of nearRightCandidates) {
      const clamped = clampFloatingLayout({ ...c, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
      if (!rectsIntersect(clamped, anchorPadded) && !intersectsAny(clamped, avoidRects)) return clamped;
    }
    // Nudge near-right downward
    const maxOff = safeBounds.bottom - safeBounds.top - height;
    for (let off = gap; off < maxOff; off += 8) {
      const n = clampFloatingLayout({ left: nearRightLeft, top: safeBounds.top + off, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
      if (!rectsIntersect(n, anchorPadded) && !intersectsAny(n, avoidRects)) return n;
    }
    let lr = clampFloatingLayout(
      { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap * 3, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
    lr = clampFloatingLayout(
      { left: anchorRect!.left - width - gap, top: anchorMidY - height / 2, width, height },
      { bounds: safeBounds, protectedRects: chromeRects },
    );
    if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
    return lr;
  }

  // Zone C (>72%): place at near-right (Reader Tools left edge), not viewport far right.
  const rightCandidates: Array<{ left: number; top: number }> = [
    { left: nearRightLeft, top: anchorRect!.top },
    { left: nearRightLeft, top: anchorMidY - height / 2 },
    { left: nearRightLeft, top: Math.max(safeBounds.top + gap, safeBounds.bottom - height - gap) },
  ];
  for (const c of rightCandidates) {
    const clamped = clampFloatingLayout({ ...c, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
    if (!rectsIntersect(clamped, anchorPadded) && !intersectsAny(clamped, avoidRects)) return clamped;
  }
  // Nudge near-right downward
  const maxOff = safeBounds.bottom - safeBounds.top - height;
  for (let off = gap; off < maxOff; off += 8) {
    const n = clampFloatingLayout({ left: nearRightLeft, top: safeBounds.top + off, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
    if (!rectsIntersect(n, anchorPadded) && !intersectsAny(n, avoidRects)) return n;
  }
  let lr = clampFloatingLayout(
    { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap * 3, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
  lr = clampFloatingLayout(
    { left: anchorRect!.left - width - gap, top: anchorMidY - height / 2, width, height },
    { bounds: safeBounds, protectedRects: chromeRects },
  );
  if (!rectsIntersect(lr, anchorPadded) && !intersectsAny(lr, avoidRects)) return lr;
  return lr;
}
