// Memory only, scoped to this document. The signal filters passive page loads,
// not an identity or an anti-fraud guarantee. Never retain the event or key.
let active = false;
export function hasInteraction() {
  return active;
}
export function resetInteraction() {
  active = false;
}

const navigationKeys = new Set([
  "Enter",
  " ",
  "Tab",
  "ArrowDown",
  "ArrowUp",
  "ArrowLeft",
  "ArrowRight",
  "PageDown",
  "PageUp",
  "Home",
  "End",
]);

export function acceptInteraction(event: Event) {
  if (
    !event.isTrusted ||
    !document.hasFocus() ||
    ("prerendering" in document && document.prerendering) ||
    navigator.webdriver
  )
    return false;
  const e = event as MouseEvent | KeyboardEvent | TouchEvent;
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  switch (event.type) {
    case "click":
    case "pointerdown":
      if ((event as MouseEvent).button !== 0) return false;
      break;
    case "touchstart":
      if (!(event as TouchEvent).touches?.length) return false;
      break;
    case "keydown":
      if (!navigationKeys.has((event as KeyboardEvent).key)) return false;
      break;
    case "wheel": {
      const wheel = event as WheelEvent;
      if (!wheel.deltaY && !wheel.deltaX) return false;
      break;
    }
    case "input":
      // Ignore automatic form population with no preceding user activation.
      if (!navigator.userActivation?.isActive) return false;
      break;
    default:
      return false;
  }
  active = true;
  return true;
}
