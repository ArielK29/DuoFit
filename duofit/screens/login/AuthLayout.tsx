import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Keyboard, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Logo } from '@components/Logo';
import { authLogoWidth, keyboardEventsFor } from '@lib/authKeyboard';
import { useLayout } from '@lib/useLayout';
import { theme } from '@styles/theme';

interface AuthLayoutProps {
  subtitle: string;
  description?: string;
  children: React.ReactNode;
}

function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const events = keyboardEventsFor(Platform.OS);
    const show = Keyboard.addListener(events.show, () => setOpen(true));
    const hide = Keyboard.addListener(events.hide, () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

// Shared frame for the sign-in / sign-up / forgot-password screens.
export const AuthLayout: React.FC<AuthLayoutProps> = ({ subtitle, description, children }) => {
  // Small phones (375px wide) get a smaller logo so the form stays above the keyboard.
  const { isSmall } = useLayout();
  // With the keyboard open there is room for the form only: shrink the logo and drop the description, otherwise the password field and the
  // button end up under the keyboard (seen on a Samsung with edge-to-edge, where the window does not resize).
  // On iPhone the logo was pushed up and cut (QA run 2, flow 4): it now changes with the keyboard animation, and hides on a small phone.
  const keyboardOpen = useKeyboardOpen();
  const logoWidth = authLogoWidth(keyboardOpen, isSmall);

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={[styles.header, keyboardOpen && styles.headerCompact]}>
          {logoWidth !== null && <Logo width={logoWidth} />}
          <Text style={styles.subtitle}>{subtitle}</Text>
          {description && !keyboardOpen && <Text style={styles.description}>{description}</Text>}
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export const authStyles = StyleSheet.create({
  errorText: {
    color: theme.colors.error,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
    fontSize: 14,
    fontFamily: theme.typography.bodySmall.fontFamily,
  },
  linkRow: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  linkText: {
    color: theme.colors.cyan,
    fontSize: 15,
    fontFamily: theme.typography.label.fontFamily,
  },
  muted: {
    color: theme.colors.textTertiary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    fontFamily: theme.typography.label.fontFamily,
  },
  successTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontFamily: theme.typography.h2.fontFamily,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  successText: {
    color: theme.colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: theme.typography.body.fontFamily,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  buttons: {
    gap: theme.spacing.sm,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    paddingHorizontal: theme.spacing.lg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  headerCompact: {
    marginBottom: theme.spacing.md,
  },
  subtitle: {
    fontSize: 18,
    fontFamily: theme.typography.h3.fontFamily,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  description: {
    fontSize: 14,
    fontFamily: theme.typography.bodySmall.fontFamily,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
