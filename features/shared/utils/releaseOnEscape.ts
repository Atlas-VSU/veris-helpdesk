export function releaseOnEscape(button: HTMLButtonElement, pointerId: number) {
  // Pointerup and pointercancel release capture automatically.
  try {
    if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "NotFoundError")) throw error;
  }
}
