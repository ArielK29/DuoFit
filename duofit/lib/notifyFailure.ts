import { Alert, Platform } from 'react-native';
import { failureText } from '@lib/inviteAnswerError';

// One plain message when something that should have been saved on the server did not go through.
export function notifyFailure(message?: string, title = 'משהו השתבש'): void {
  const text = failureText(message);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(text);
    return;
  }
  Alert.alert(title, text);
}
