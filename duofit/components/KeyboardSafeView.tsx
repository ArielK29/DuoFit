import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, View, ViewProps } from 'react-native';
import { keyboardOverlap } from '@lib/keyboardOverlap';

// Keeps the bottom of a screen (the chat input and its send button) above the keyboard.
// iPhone: KeyboardAvoidingView left the input under the keyboard in the chat (TestFlight, build 50). Here the screen measures its own
// bottom edge in the window and lifts it by exactly the part the keyboard covers, so it does not depend on how the navigator pads the screen.
// Android keeps KeyboardAvoidingView, as before.
export function KeyboardSafeView({ style, children, ...rest }: ViewProps) {
  const ref = useRef<View>(null);
  const keyboardTop = useRef<number | null>(null);
  const [padding, setPadding] = useState(0);

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    node.measureInWindow((_x, y, _width, height) => setPadding(keyboardOverlap(y + height, keyboardTop.current)));
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    // One event covers opening, closing and changing the keyboard (emoji, predictions); when it is closed its top is the screen bottom.
    const change = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      measure();
    });
    const hide = Keyboard.addListener('keyboardWillHide', () => {
      keyboardTop.current = null;
      setPadding(0);
    });
    return () => {
      change.remove();
      hide.remove();
    };
  }, [measure]);

  if (Platform.OS !== 'ios') {
    return (
      <KeyboardAvoidingView style={style} behavior="padding" {...rest}>
        {children}
      </KeyboardAvoidingView>
    );
  }
  // The padding sits inside the same box, so the measured bottom edge does not move when it changes.
  return (
    <View ref={ref} style={[style, { paddingBottom: padding }]} onLayout={measure} {...rest}>
      {children}
    </View>
  );
}
