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

export function resolveFloatingPosition({
  anchorRect,
  floatingSize,
  bounds,
  protectedRects,
  avoidRects = [],
  gap = 14,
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

  // 如果锚点不可见，优先使用 lastStablePosition
  if (!anchorVisible && lastStablePosition) {
    return clampFloatingLayout(lastStablePosition, { bounds: safeBounds, protectedRects: chromeRects });
  }

  // 如果锚点不可见且没有稳定位置，居中显示
  if (!anchorVisible) {
    const centerTop = Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2);
    const centerLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);
    return clampFloatingLayout({ left: centerLeft, top: centerTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
  }

  const anchorMidX = anchorRect!.left + anchorRect!.width / 2;
  const anchorMidY = anchorRect!.top + anchorRect!.height / 2;
  const centerLeft = Math.max(safeBounds.left, (safeBounds.left + safeBounds.right) / 2 - width / 2);
  const centerTop = Math.max(safeBounds.top, (safeBounds.top + safeBounds.bottom) / 2 - height / 2);

  // Preferred candidates: near anchor, then center of viewport
  const rawCandidates: Array<{ left: number; top: number }> = [
    // 1. Below the anchor, centered on anchor
    { left: anchorMidX - width / 2, top: anchorRect!.top + anchorRect!.height + gap },
    // 2. Above the anchor, centered on anchor
    { left: anchorMidX - width / 2, top: anchorRect!.top - height - gap },
    // 3. Below but left-aligned with anchor (useful for wide anchors)
    { left: anchorRect!.left, top: anchorRect!.top + anchorRect!.height + gap },
    // 4. Above but left-aligned with anchor
    { left: anchorRect!.left, top: anchorRect!.top - height - gap },
    // 5. To the right of anchor
    { left: anchorRect!.left + anchorRect!.width + gap, top: anchorMidY - height / 2 },
    // 6. To the left of anchor
    { left: anchorRect!.left - width - gap, top: anchorMidY - height / 2 },
    // 7. Center of viewport (better than bottom-right)
    { left: centerLeft, top: centerTop },
    // 8. Top of safe area, centered
    { left: centerLeft, top: safeBounds.top + gap },
  ];

  const unsafeRects = [...chromeRects, ...avoidRects];
  const candidates = rawCandidates.map((candidate) =>
    clampFloatingLayout({ ...candidate, width, height }, { bounds: safeBounds, protectedRects: chromeRects }),
  );
  const valid = candidates.find((candidate) => !unsafeRects.some((rect) => rectsIntersect(candidate, rect)));

  return valid ?? candidates[0] ?? clampFloatingLayout({ left: centerLeft, top: centerTop, width, height }, { bounds: safeBounds, protectedRects: chromeRects });
}
