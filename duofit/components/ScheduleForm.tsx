import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Platform, Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, Clock, MapPin } from 'lucide-react-native';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { AreaPicker } from '@components/AreaPicker';
import { useAuth } from '@hooks/useAuth';
import { usePublicPlaces } from '@hooks/usePublicPlaces';
import { theme } from '@styles/theme';
import { visualRightText } from '@lib/rtl';
import { createSubmitGuard } from '@lib/loadState';
import { dateConfirmQuestion, fullHebrewDate, needsDateConfirm, scheduleHint } from '@lib/scheduleHint';
import { MAX_PLACE_LENGTH } from '@lib/placeSearch';
import { groupPlaces, placeDetail, validatePlaceRequest, type PublicPlace } from '@lib/publicPlaces';
import { requestPlace } from '@lib/remotePlaces';
import { DEMO_DATA } from '@lib/demo';
import { applyPickerChange } from '@lib/pickerChange';

// Members meet only in public places: the place is always one row of the approved list (the server enforces the same rule).
export interface ChosenPlace {
  id: string;
  name: string;
}

function defaultScheduledAt(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(18, 0, 0, 0);
  return date;
}

interface ScheduleFormProps {
  confirmLabel: string;
  onConfirm: (scheduledAt: Date, place: ChosenPlace) => void;
}

type RequestStatus = 'idle' | 'sending' | 'sent' | 'error';

// Shared date/time/place picker used by both direct scheduling
// (ScheduleWorkoutScreen) and chat workout invites (InviteToWorkoutScreen).
export const ScheduleForm: React.FC<ScheduleFormProps> = ({ confirmLabel, onConfirm }) => {
  const [scheduledAt, setScheduledAt] = useState(defaultScheduledAt);
  const hint = scheduleHint(scheduledAt, new Date());
  // The server accepts workouts from now until 90 days ahead.
  const [pickerBounds] = useState(() => ({ min: new Date(), max: new Date(Date.now() + 89 * 24 * 3600 * 1000) }));

  // The approved public places (a server list; the five built-in venues in demo builds).
  const places = usePublicPlaces((state) => state.places);
  const areas = usePublicPlaces((state) => state.areas);
  const placesStatus = usePublicPlaces((state) => state.status);
  const loadPlaces = usePublicPlaces((state) => state.load);
  // Read the server list every time the form opens: a place may have been added or switched off since the last read.
  useEffect(() => {
    loadPlaces(true);
  }, [loadPlaces]);
  const myAreaId = useAuth((state) => state.user?.areaId ?? null);

  // The chosen place is kept by id and looked up in the current list, so a place that was switched off while the form was
  // open can no longer be confirmed.
  const [placeId, setPlaceId] = useState<string | null>(null);
  const place = places.find((option) => option.id === placeId) ?? null;
  const [query, setQuery] = useState('');
  const groups = groupPlaces(places, query, myAreaId, areas);
  const noMatch = groups.inArea.length === 0 && groups.elsewhere.length === 0;

  // A place that is missing from the list is sent to a reviewer; it never becomes selectable by itself.
  const [requesting, setRequesting] = useState(false);
  const [requestName, setRequestName] = useState('');
  const [requestArea, setRequestArea] = useState<number | null>(myAreaId);
  const [requestStatus, setRequestStatus] = useState<RequestStatus>('idle');
  const requestProblem = requestName.trim() ? validatePlaceRequest(requestName, requestArea) : null;
  const canSendRequest = requestStatus !== 'sending' && validatePlaceRequest(requestName, requestArea) === null;

  // A double tap must not send the request twice (state is not updated between two taps in the same moment).
  const requestInFlight = useRef(false);
  const sendRequest = async () => {
    if (!canSendRequest || requestInFlight.current) return;
    requestInFlight.current = true;
    setRequestStatus('sending');
    try {
      const ok = await requestPlace(requestName, requestArea as number);
      setRequestStatus(ok ? 'sent' : 'error');
      if (ok) setRequestName('');
    } finally {
      requestInFlight.current = false;
    }
  };

  // A double tap on the confirm button must not send two invitations or schedule two workouts.
  const confirmOnce = useRef(createSubmitGuard()).current;
  const [activePicker, setActivePicker] = useState<'date' | 'time' | null>(null);

  // A date more than 30 days ahead is confirmed first: the month is easy to miss in the picker (QA run 2, flow 13).
  const submit = () => {
    if (!place) return;
    const send = () => confirmOnce(() => onConfirm(scheduledAt, { id: place.id, name: place.name }));
    if (!needsDateConfirm(scheduledAt, new Date())) {
      send();
      return;
    }
    const title = dateConfirmQuestion(scheduledAt);
    const message = 'האימון רחוק יותר מחודש. בדוק שבחרת את החודש הנכון.';
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}

${message}`)) send();
      return;
    }
    Alert.alert(title, message, [
      { text: 'שנה תאריך', style: 'cancel' },
      { text: 'כן, שלח', onPress: send },
    ]);
  };

  // iPhone: the picker opens right under the date and time buttons (a month calendar for the date, a large wheel for the
  // time) and stays open until "סיום". It used to open at the bottom of the form, under the place list, and closed after
  // the first turn. Android: the system dialog as before.
  const handlePickerChange = (event: { type: string }, selected?: Date) => {
    const mode = activePicker;
    if (!mode) return;
    const { next, close } = applyPickerChange(Platform.OS, mode, scheduledAt, event, selected);
    if (close) setActivePicker(null);
    if (next.getTime() !== scheduledAt.getTime()) setScheduledAt(next);
  };
  const togglePicker = (mode: 'date' | 'time') =>
    setActivePicker((open) => (open === mode && Platform.OS === 'ios' ? null : mode));

  const renderPlace = (option: PublicPlace) => {
    const selected = place?.id === option.id;
    const detail = placeDetail(option, areas);
    return (
      <Pressable
        key={option.id}
        style={[styles.locationPill, selected && styles.locationPillSelected]}
        onPress={() => setPlaceId(option.id)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={detail ? `${option.name}, ${detail}` : option.name}
      >
        <MapPin color={selected ? theme.colors.black : theme.colors.textSecondary} size={14} strokeWidth={2} />
        <View style={styles.locationTextWrap}>
          <Text style={[styles.locationText, selected && styles.locationTextSelected]}>{option.name}</Text>
          {detail ? <Text style={[styles.locationDetail, selected && styles.locationTextSelected]}>{detail}</Text> : null}
        </View>
      </Pressable>
    );
  };

  // The place list is long: it scrolls, and the confirm button stays below it, always within reach.
  return (
    <View style={styles.form}>
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
      <Card style={styles.section}>
        <Text style={styles.sectionLabel}>מתי</Text>
        <View style={styles.dateTimeRow}>
          <Pressable
            style={[styles.dateTimeButton, activePicker === 'date' && styles.dateTimeButtonActive]}
            onPress={() => togglePicker('date')}
            accessibilityRole="button"
            accessibilityLabel="בחירת תאריך"
          >
            <Calendar color={theme.colors.cyan} size={18} strokeWidth={2} />
            <Text style={styles.dateTimeText}>
              {scheduledAt.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.dateTimeButton, activePicker === 'time' && styles.dateTimeButtonActive]}
            onPress={() => togglePicker('time')}
            accessibilityRole="button"
            accessibilityLabel="בחירת שעה"
          >
            <Clock color={theme.colors.cyan} size={18} strokeWidth={2} />
            <Text style={styles.dateTimeText}>
              {scheduledAt.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </Pressable>
        </View>
        {activePicker ? (
          <View style={Platform.OS === 'ios' ? styles.pickerPanel : undefined}>
            <DateTimePicker
              value={scheduledAt}
              mode={activePicker}
              minimumDate={pickerBounds.min}
              maximumDate={pickerBounds.max}
              display={Platform.OS === 'ios' ? (activePicker === 'date' ? 'inline' : 'spinner') : 'default'}
              locale="he-IL"
              themeVariant="dark"
              accentColor={theme.colors.cyan}
              textColor={theme.colors.text}
              onChange={handlePickerChange}
              style={Platform.OS === 'ios' ? styles.pickerIos : undefined}
            />
            {Platform.OS === 'ios' ? (
              <Button label="סיום" variant="primary" size="lg" onPress={() => setActivePicker(null)} />
            ) : null}
          </View>
        ) : null}
        <Text style={styles.fullDate} accessibilityLiveRegion="polite">
          {fullHebrewDate(scheduledAt)}
        </Text>
        <Text style={[styles.hint, hint.warn && styles.hintWarn]} accessibilityLiveRegion="polite">
          {hint.text}
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionLabel}>איפה</Text>
        <Text style={styles.safetyNote}>מטעמי בטיחות נפגשים רק במקומות ציבוריים מהרשימה (פארק, חוף, מגרש או חדר כושר).</Text>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="חפש מקום ציבורי"
          maxLength={MAX_PLACE_LENGTH}
          accessibilityLabel="חיפוש מקום"
        />

        {place ? <Text style={styles.chosenLine}>{`המקום שנבחר: ${[place.name, placeDetail(place, areas)].filter(Boolean).join(' · ')}`}</Text> : null}
        {placesStatus === 'loading' || placesStatus === 'idle' ? <Text style={styles.hint}>טוענים את המקומות...</Text> : null}
        {placesStatus === 'failed' ? (
          <View>
            <Text style={[styles.hint, styles.hintWarn]}>לא הצלחנו לטעון את רשימת המקומות. בדוק את החיבור ונסה שוב.</Text>
            <Button label="נסה שוב" variant="secondary" size="lg" onPress={() => loadPlaces(true)} />
          </View>
        ) : null}

        {placesStatus === 'ready' ? (
          <>
            {groups.inArea.length > 0 ? (
              <>
                <Text style={styles.groupLabel}>באזור שלי</Text>
                <View style={styles.locationsWrap}>{groups.inArea.map(renderPlace)}</View>
              </>
            ) : null}
            {groups.elsewhere.length > 0 ? (
              <>
                <Text style={styles.groupLabel}>{groups.inArea.length > 0 || myAreaId !== null ? 'אזורים אחרים' : 'מקומות ציבוריים'}</Text>
                <View style={styles.locationsWrap}>{groups.elsewhere.map(renderPlace)}</View>
              </>
            ) : null}
            {noMatch ? <Text style={styles.hint}>אין מקום כזה ברשימה.</Text> : null}
            {!DEMO_DATA ? (
              <Pressable
                style={styles.requestLink}
                onPress={() => setRequesting((open) => !open)}
                accessibilityRole="button"
                accessibilityLabel="בקש להוסיף מקום"
              >
                <Text style={styles.requestLinkText}>{requesting ? 'סגור' : 'המקום שלי לא ברשימה? בקש להוסיף מקום'}</Text>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </Card>

      {requesting && !DEMO_DATA ? (
        <Card style={styles.section}>
          <Text style={styles.sectionLabel}>בקשה להוספת מקום</Text>
          <Text style={styles.safetyNote}>
            אפשר להציע רק מקום ציבורי ופתוח לכולם. אנחנו בודקים כל הצעה לפני שהיא מופיעה ברשימה, ולכן ההזמנה תישלח אחרי שתבחר מקום מהרשימה.
          </Text>
          <Input
            value={requestName}
            onChangeText={(text) => {
              setRequestName(text);
              if (requestStatus !== 'sending') setRequestStatus('idle');
            }}
            placeholder="שם המקום (למשל: פארק הדרים)"
            maxLength={MAX_PLACE_LENGTH}
            accessibilityLabel="שם המקום המוצע"
          />
          <Text style={styles.groupLabel}>באיזו עיר?</Text>
          <AreaPicker areas={areas} value={requestArea} onChange={setRequestArea} />
          {requestProblem ? <Text style={[styles.hint, styles.hintWarn]}>{requestProblem}</Text> : null}
          {requestStatus === 'sent' ? <Text style={styles.hint}>תודה! ההצעה נשלחה ונבדוק אותה.</Text> : null}
          {requestStatus === 'error' ? <Text style={[styles.hint, styles.hintWarn]}>לא הצלחנו לשלוח. נסה שוב בעוד רגע.</Text> : null}
          <View style={styles.requestButton}>
            <Button
              label="שלח הצעה"
              variant="secondary"
              size="lg"
              disabled={!canSendRequest}
              loading={requestStatus === 'sending'}
              onPress={sendRequest}
            />
          </View>
        </Card>
      ) : null}
      </ScrollView>

      <View style={styles.ctaWrapper}>
        <Button
          label={confirmLabel}
          variant="primary"
          size="lg"
          disabled={!place}
          onPress={submit}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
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
  groupLabel: {
    width: '100%',
    fontSize: 13,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
    ...visualRightText,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  safetyNote: {
    width: '100%',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: theme.typography.bodySmall.fontFamily,
    color: theme.colors.text,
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
  chosenLine: {
    width: '100%',
    fontSize: 14,
    fontFamily: theme.typography.bodySmallBold.fontFamily,
    color: theme.colors.cyan,
    ...visualRightText,
    marginTop: theme.spacing.sm,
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
  dateTimeButtonActive: {
    borderWidth: 2,
    borderColor: theme.colors.cyan,
  },
  pickerPanel: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surfaceHover,
    borderRadius: theme.borderRadius.lg,
  },
  pickerIos: {
    alignSelf: 'stretch',
  },
  dateTimeText: {
    fontSize: 15,
    fontFamily: theme.typography.bodySmallBold.fontFamily,
    color: theme.colors.text,
  },
  requestLink: {
    minHeight: 48,
    justifyContent: 'center',
    marginTop: theme.spacing.sm,
  },
  requestLinkText: {
    width: '100%',
    fontSize: 14,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.cyan,
    ...visualRightText,
  },
  requestButton: {
    marginTop: theme.spacing.md,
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
  locationTextWrap: {
    paddingVertical: theme.spacing.xs,
  },
  locationDetail: {
    fontSize: 12,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
    opacity: 0.8,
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
    paddingTop: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
});
