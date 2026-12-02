// Layout decisions for the sign-in / sign-up / forgot-password frame while the keyboard is open.
// Kept free of React Native imports so it can be unit tested.

export type KeyboardEventPair = { show: 'keyboardWillShow' | 'keyboardDidShow'; hide: 'keyboardWillHide' | 'keyboardDidHide' };

// iOS sends "will" events together with the keyboard animation, so the logo shrinks while KeyboardAvoidingView adds its padding and is
// never pushed up and cut (QA run 2, flow 4). Android only sends "did" events.
export function keyboardEventsFor(os: string): KeyboardEventPair {
  return os === 'ios' ? { show: 'keyboardWillShow', hide: 'keyboardWillHide' } : { show: 'keyboardDidShow', hide: 'keyboardDidHide' };
}

// Logo width in the auth frame, or null to hide it. On a small phone (iPhone SE, 375px) with the keyboard open there is no room for the
// logo above email, password, the button and "שכחתי סיסמה", so it is hidden; on larger phones it shrinks.
export function authLogoWidth(keyboardOpen: boolean, isSmall: boolean): number | null {
  if (keyboardOpen) return isSmall ? null : 110;
  return isSmall ? 220 : 280;
}
