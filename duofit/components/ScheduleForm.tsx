import React, { useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Clock, MapPin } from 'lucide-react-native';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { PLACES } from '@constants/places';
import { theme } from '@styles/theme';
import { visualRightText } from '@lib/rtl';
import { createSubmitGuard } from '@lib/loadState';
import { dateConfirmQuestion, fullHebrewDate, needsDateConfirm, scheduleHint } from '@lib/scheduleHint';
import { checkText } from '@lib/contentFilter';
import { customPlace, filterPlaces, MAX_PLACE_LENGTH, privatePlaceProblem } from '@lib/placeSearch';

// The same venues as the Matches > Places map.
const LOCATIONS = PLACES.map((place) => place.name);

function defaultScheduledAt(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(18, 0, 0, 0);
  return date;
}

function mergeDatePart(base: Date, datePart: Date): Date {
  const merged = new Date(base);
  merged.setFullYear(datePart.getFullYear(), datePart.getMonth(), datePart.getDate());
  return merged;
}

function mergeTimePart(base: Date, timePart: Date): Date {
  const merged = new Date(base);
  merged.setHours(timePart.getHours(), timePart.getMinutes(), 0, 0);
  return merged;
}

interface ScheduleFormProps {
  confirmLabel: string;
  onConfirm: (scheduledAt: Date, location: string) => void;
}

// Shared date/time/location picker used by both direct scheduling
// (ScheduleWorkoutScreen) and chat workout invites (InviteToWorkoutScreen).
export const ScheduleForm: React.FC<ScheduleFormProps> = ({ confirmLabel, onConfirm }) => {
  const [scheduledAt, setScheduledAt] = useState(defaultScheduledAt);
  const hint = scheduleHint(scheduledAt, new Date());
  // The server accepts workouts from now until 90 days ahead.
  const [pickerBounds] = useState(() => ({ min: new Date(), max: new Date(Date.now() + 89 * 24 * 3600 * 1000) }));
  const [location, setLocation] = useState<string | null>(null);
  const isOwnPlace = location !== null && !LOCATIONS.includes(location);
  // Search the known venues, or type any other place.
  const [query, setQuery] = useState('');
  const visibleLocations = filterPlaces(LOCATIONS, query);
  const own = customPlace(query, LOCATIONS);
  // A place the member typed must be a public place: words that point to a home are refused, and the member confirms it.
  const [publicConfirmed, setPublicConfirmed] = useState(false);
  const ownPrivate = own !== null ? privatePlaceProblem(own) : null;
  const ownBlocked = own !== null && (!checkText(own).ok || ownPrivate !== null);
  // A double tap on the confirm button must not send two invitations or schedule two workouts.
  const confirmOnce = useRef(createSubmitGuard()).current;
  const [activePicker, setActivePicker] = useState<'date' | 'time' | null>(null);

  // A date more than 30 days ahead is confirmed first: the month is easy to miss in the picker (QA run 2, flow 13).
  const submit = () => {
    if (!location) return;
    const send = () => confirmOnce(() => onConfirm(scheduledAt, location));
    if (!needsDateConfirm(scheduledAt, new Date())) {
      send();
      return;
    }
    const title = dateConfirmQuestion(scheduledAt);
    const message = 'האימון רחוק יותר מחודש. בדוק שבחרת את החודש הנכון.';
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) send();
      return;
    }
    Alert.alert(title, message, [
      { text: 'שנה תאריך', style: 'cancel' },
      { text: 'כן, שלח', onPress: send },
    ]);
  };

  const handlePickerChange = (event: { type: string }, selected?: Date) => {
    const mode = activePicker;
    setActivePicker(null);
    if (event.type !== 'set' || !selected || !mode) return;
    setScheduledAt((prev) => (mode === 'date' ? mergeDatePart(prev, selected) : mergeTimePart(prev, selected)));
  };

  return (
    <>
      <Card style={styles.section}>
        <Text style={styles.sectionLabel}>מתי</Text>
        <View style={styles.dateTimeRow}>
          <Pressable style={styles.dateTimeButton} onPress={() => setActivePicker('date')}>
            <Calendar color={theme.colors.cyan} size={18} strokeWidth={2} />
            <Text style={styles.dateTimeText}>
              {scheduledAt.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}
            </Text>
          </Pressable>
          <Pressable style={styles.dateTimeButton} onPress={() => setActivePicker('time')}>
            <Clock color={theme.colors.cyan} size={18} strokeWidth={2} />
            <Text style={styles.dateTimeText}>
              {scheduledAt.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.fullDate} accessibilityLiveRegion="polite">
          {fullHebrewDate(scheduledAt)}
        </Text>
        <Text style={[styles.hint, hint.warn && styles.hintWarn]} accessibilityLiveRegion="polite">
          {hint.text}
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionLabel}>איפה</Text>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="חפש מקום או הקלד כל מקום אחר"
          maxLength={MAX_PLACE_LENGTH}
          accessibilityLabel="חיפוש מקום"
        />
        <View style={styles.locationsWrap}>
          {own && (
            <Pressable
              style={[styles.locationPill, location === own && styles.locationPillSelected]}
              onPress={() => !ownBlocked && setLocation(own)}
              disabled={ownBlocked}
              accessibilityRole="button"
              accessibilityLabel={`השתמש במקום ${own}`}
            >
              <MapPin color={location === own ? theme.colors.black : theme.colors.cyan} size={14} strokeWidth={2} />
              <Text style={[styles.locationText, location === own && styles.locationTextSelected]}>{`מקום אחר: ${own}`}</Text>
            </Pressable>
          )}
          {ownBlocked && <Text style={styles.hintWarn}>{ownPrivate ?? 'המקום כולל ביטוי שאינו מותר. שנה את הניסוח'}</Text>}
          {visibleLocations.length === 0 && !own && <Text style={styles.hint}>אין מקום כזה ברשימה. הקלד את שם המקום ואפשר לבחור בו.</Text>}
          {visibleLocations.map((option) => (
            <Pressable
              key={option}
              style={[styles.locationPill, location === option && styles.locationPillSelected]}
              onPress={() => setLocation(option)}
            >
              <MapPin
                color={location === option ? theme.colors.black : theme.colors.textSecondary}
                size={14}
                strokeWidth={2}
              />
              <Text style={[styles.locationText, location === option && styles.locationTextSelected]}>{option}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {isOwnPlace && (
        <Pressable
          style={styles.publicConfirm}
          onPress={() => setPublicConfirmed(!publicConfirmed)}
          accessibilityRole="checkbox"
          aria-checked={publicConfirmed}
        >
          <View style={[styles.checkbox, publicConfirmed && styles.checkboxOn]} />
          <Text style={styles.publicConfirmText}>אני מאשר: זה מקום ציבורי ופתוח לכולם (פארק, חוף, מגרש או חדר כושר), לא בית או מקום פרטי</Text>
        </Pressable>
      )}

      {activePicker && (
        <DateTimePicker
          value={scheduledAt}
          mode={activePicker}
          minimumDate={pickerBounds.min}
          maximumDate={pickerBounds.max}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handlePickerChange}
        />
      )}

      <View style={styles.ctaWrapper}>
        <Button
          label={confirmLabel}
          variant="primary"
          size="lg"
          disabled={!location || (isOwnPlace && !publicConfirmed)}
          onPress={submit}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.spacing.md,
    borderRadius: theme.borderRadius.xl * 1.5,
  },
  sectionLabel: {
    width: '100%',
    fontSize: 14,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
    ...visualRightText,
    marginBottom: theme.spacing.md,
  },
  hint: {
    width: '100%',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
    ...visualRightText,
    marginTop: theme.spacing.sm,
  },
  fullDate: {
    width: '100%',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: theme.typography.bodySmallBold.fontFamily,
    color: theme.colors.text,
    ...visualRightText,
    marginTop: theme.spacing.sm,
  },
  hintWarn: {
    color: theme.colors.warning,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    minHeight: 52,
    backgroundColor: theme.colors.surfaceHover,
    borderRadius: theme.borderRadius.lg,
  },
  dateTimeText: {
    fontSize: 15,
    fontFamily: theme.typography.bodySmallBold.fontFamily,
    color: theme.colors.text,
  },
  publicConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    minHeight: 48,
    marginBottom: theme.spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.textSecondary,
  },
  checkboxOn: {
    backgroundColor: theme.colors.cyan,
    borderColor: theme.colors.cyan,
  },
  publicConfirmText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
    fontFamily: theme.typography.bodySmall.fontFamily,
    ...visualRightText,
  },
  locationsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: 48,
    backgroundColor: theme.colors.surfaceHover,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.lg,
  },
  locationPillSelected: {
    backgroundColor: theme.colors.cyan,
  },
  locationText: {
    fontSize: 14,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
  },
  locationTextSelected: {
    color: theme.colors.black,
  },
  ctaWrapper: {
    marginTop: 'auto',
    marginBottom: theme.spacing.xl,
  },
});
