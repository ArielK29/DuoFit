// How much of a screen's bottom is covered by the keyboard, both numbers in window coordinates (the screen's own bottom edge and the
// top edge of the keyboard). Used by KeyboardSafeView to lift the chat input above the keyboard on iPhone. Kept free of React Native
// imports so it can be unit tested.
export function keyboardOverlap(containerBottom: number, keyboardTop: number | null): number {
  if (keyboardTop === null || !Number.isFinite(keyboardTop) || !Number.isFinite(containerBottom)) return 0;
  // A keyboard top at or above the top of the window is a bad reading, not a keyboard that fills the whole screen.
  if (keyboardTop <= 0) return 0;
  return Math.max(0, containerBottom - keyboardTop);
}
