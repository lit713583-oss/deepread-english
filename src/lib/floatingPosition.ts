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
  // Like resolveFloatingPosition but prefers BELOW the anchor first (dock should never float above sentence text)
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
  const safeTop = safeBounds.top + gap;

  const unsafeRects = [...chromeRects, ...avoidRects];
  if (anchorRect && hasVisibleArea(anchorRect)) {
    unsafeRects.push({
      top: anchorRect.top - 4,
      left: anchorRect.left - 4,
      width: anchorRect.width + 8,
      height: anchorRect.height + 8,
    });
  }

  // Dock-priority candidates: below → bottom boundary → above (last resort) → center
  const candidates: Array<{ left: number; top: number }> = [
    // 1. Below anchor, centered
    { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap },
    // 2. Below anchor, left-aligned
    { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap },
    // 3. Bottom of safe area (temporary dock)
    { left: anchorMidX - width / 2, top: safeBounds.bottom - height - gap },
    // 4. Bottom boundary, left-aligned
    { left: anchorRect!.left, top: safeBounds.bottom - height - gap },
    // 5. Above anchor, centered (last resort)
    { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap },
    // 6. Above anchor, left-aligned
    { left: anchorRect!.left, top: anchorRect!.top - height - gap },
    // 7. Center of viewport
    { left: safeLeft, top: Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2) },
    // 8. Top of safe area
    { left: safeLeft, top: safeTop },
  ];

  const anchorPadded = unsafeRects[unsafeRects.length - 1]!;
  for (const candidate of candidates) {
    const clamped = clampFloatingLayout({ ...candidate, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
    const overlapsAnchor = rectsIntersect(clamped, anchorPadded);
    if (!overlapsAnchor && !unsafeRects.slice(0, -1).some((r) => rectsIntersect(clamped, r))) {
      return clamped;
    }
  }

  return clampFloatingLayout({ left: safeLeft, top: safeTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
}

export function resolveFloatingPosition({
  anchorRect,
  floatingSize,
  bounds,
  protectedRects,
  avoidRects = [],
  gap = 12,
  lastStablePosition,
}: {
  anchorRect?: FloatingRect | null;
  floatingSize: Pick<FloatingRect, 'width' | 'height'>;
  bounds?: FloatingBounds;
  protectedRects?: FloatingRect[];
  avoidRects?: FloatingRect[];
  gap?: number;
  lastStablePosition?: FloatingRect | null;
}): FloatingRect {
  const chromeRects = protectedRects ?? readProtectedChromeRects();
  const safeBounds = bounds ?? getSafeArea(8);
  const width = floatingSize.width;
  const height = floatingSize.height;
  const anchorVisible = anchorRect ? hasVisibleArea(anchorRect) : false;

  // If anchor is not visible, prefer last stable position or center
  if (!anchorVisible) {
    if (lastStablePosition) {
      return clampFloatingLayout(lastStablePosition, { bounds: safeBounds, protectedRects: chromeRects });
    }
    const centerTop = Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2);
    const centerLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);
    return clampFloatingLayout({ left: centerLeft, top: centerTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
  }

  const anchorMidX = anchorRect!.left + anchorRect!.width / 2;
  const anchorMidY = anchorRect!.top + anchorRect!.height / 2;
  const centerLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);
  const centerTop = Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2);

  // All rects that the popover must NOT overlap: chrome rects + avoid rects + the anchor/selection itself
  const unsafeRects = [...chromeRects, ...avoidRects];
  if (anchorRect && hasVisibleArea(anchorRect)) {
    // Add the anchor rect with padding so the popover doesn't cover the selection
    unsafeRects.push({
      top: anchorRect.top - 4,
      left: anchorRect.left - 4,
      width: anchorRect.width + 8,
      height: anchorRect.height + 8,
    });
  }

  // Preferred candidates from best to worst
  const rawCandidates: Array<{ left: number; top: number }> = [
    // 1. Above the anchor, centered
    { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap },
    // 2. Below the anchor, centered
    { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap },
    // 3. Right of anchor, vertically centered
    { left: anchorRect!.left + anchorRect!.width + gap, top: anchorMidY - height / 2 },
    // 4. Left of anchor, vertically centered
    { left: anchorRect!.left - width - gap, top: anchorMidY - height / 2 },
    // 5. Above, left-aligned
    { left: anchorRect!.left, top: anchorRect!.top - height - gap },
    // 6. Below, left-aligned
    { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap },
    // 7. Center of viewport
    { left: centerLeft, top: centerTop },
    // 8. Top of safe area, centered
    { left: centerLeft, top: safeBounds.top + gap },
  ];

  // Try all candidates, preferring those that don't intersect with any unsafe rect
  for (const candidate of rawCandidates) {
    const clamped = clampFloatingLayout({ ...candidate, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
    const overlapsSelection = rectsIntersect(clamped, unsafeRects[unsafeRects.length - 1]!); // Check against the padded anchor
    if (!overlapsSelection && !unsafeRects.slice(0, -1).some((rect) => rectsIntersect(clamped, rect))) {
      return clamped;
    }
  }

  // If all candidates overlap something, return the least bad one (center)
  return clampFloatingLayout({ left: centerLeft, top: centerTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
}
