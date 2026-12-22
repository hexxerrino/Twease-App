import { StyleSheet } from "react-native";

import { palette } from "@/components/palette";

export const styles = StyleSheet.create({
  field: { marginBottom: 16, gap: 5 },
  hint: { color: palette.muted, fontSize: 13 },
  row: { flexDirection: "row", gap: 8, marginTop: 4 },
  part: { flex: 1, gap: 4 },
  number: { fontVariant: ["tabular-nums"] },
  calendarToggle: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 7, minHeight: 44 },
  link: { color: palette.blue, fontWeight: "700" },
  calendar: { padding: 6 },
  calendarHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  monthButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.28%", alignItems: "center", justifyContent: "center" },
  weekday: { color: palette.muted, textAlign: "center", paddingVertical: 6 },
  day: { height: 44 },
  selectedDay: { backgroundColor: palette.red, borderRadius: 4 },
  selectedDayText: { color: palette.field, fontWeight: "700" },
  error: { color: palette.red, fontSize: 13 },
});
