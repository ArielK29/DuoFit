// What a date/time picker change does to the chosen workout time.
// iPhone shows a wheel inside the form: each turn updates the value and the wheel stays open until "סיום".
// Android shows a system dialog: it closes on OK (with the value) and on cancel (without a change).
export type PickerMode = 'date' | 'time';

export function applyPickerChange(
  platform: string,
  mode: PickerMode,
  current: Date,
  event: { type: string },
  selected?: Date,
): { next: Date; close: boolean } {
  const close = platform !== 'ios';
  if (event.type !== 'set' || !selected) return { next: current, close };
  const next = new Date(current);
  if (mode === 'date') next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
  else next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
  return { next, close };
}
