import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { Input } from '@components/Input';
import { theme } from '@styles/theme';
import { visualRightText } from '@lib/rtl';
import type { Area } from '@lib/publicPlaces';

const MAX_VISIBLE = 12;

interface AreaPickerProps {
  areas: Area[];
  value: number | null;
  onChange: (areaId: number | null) => void;
  // Shown under the search box.
  hint?: string;
}

// The member picks the CITY they train in from a fixed list (city level only: no GPS and no street is ever stored).
export const AreaPicker: React.FC<AreaPickerProps> = ({ areas, value, onChange, hint }) => {
  const [query, setQuery] = useState('');
  const { visible, hiddenCount } = useMemo(() => {
    const needle = query.trim();
    const matching = needle ? areas.filter((area) => area.name.includes(needle)) : areas;
    const list = matching.slice(0, MAX_VISIBLE);
    // The chosen city stays visible even when the search hides it.
    const chosen = areas.find((area) => area.id === value);
    return {
      visible: chosen && !list.some((area) => area.id === chosen.id) ? [chosen, ...list] : list,
      hiddenCount: Math.max(0, matching.length - MAX_VISIBLE),
    };
  }, [areas, query, value]);

  if (areas.length === 0) return null;

  return (
    <View>
      <Input value={query} onChangeText={setQuery} placeholder="חפש עיר" maxLength={40} accessibilityLabel="חיפוש עיר" />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.wrap}>
        {visible.map((area) => {
          const selected = area.id === value;
          return (
            <Pressable
              key={area.id}
              style={[styles.pill, selected && styles.pillSelected]}
              onPress={() => onChange(selected ? null : area.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`עיר ${area.name}`}
            >
              <MapPin color={selected ? theme.colors.black : theme.colors.textSecondary} size={14} strokeWidth={2} />
              <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{area.name}</Text>
            </Pressable>
          );
        })}
      </View>
      {hiddenCount > 0 ? <Text style={styles.hint}>{`יש עוד ${hiddenCount} ערים. הקלד שם עיר כדי למצוא אותה.`}</Text> : null}
      {visible.length === 0 ? <Text style={styles.hint}>לא נמצאה עיר כזו ברשימה</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  hint: {
    width: '100%',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
    ...visualRightText,
    marginTop: theme.spacing.sm,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    minHeight: 48,
    backgroundColor: theme.colors.surfaceHover,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.lg,
  },
  pillSelected: {
    backgroundColor: theme.colors.cyan,
  },
  pillText: {
    fontSize: 14,
    fontFamily: theme.typography.label.fontFamily,
    color: theme.colors.textSecondary,
  },
  pillTextSelected: {
    color: theme.colors.black,
  },
});
