import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

import { palette, paperStyles } from "@/components/palette";

import { styles } from "./styles";

const parts = [
  { label: "Day", hint: "DD", index: 2, length: 2, autoComplete: "bday-day", nativeAutoComplete: "birthdate-day" },
  { label: "Month", hint: "MM", index: 1, length: 2, autoComplete: "bday-month", nativeAutoComplete: "birthdate-month" },
  { label: "Year", hint: "YYYY", index: 0, length: 4, autoComplete: "bday-year", nativeAutoComplete: "birthdate-year" },
] as const;
const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

interface BirthdateFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function BirthdateField({ value, onChange, error }: BirthdateFieldProps) {
  const [calendar, setCalendar] = useState<Date | null>(null);
  const [year = "", month = "", day = ""] = value.split("-");
  const dateParts = [year, month, day];

  function openCalendar() {
    const today = new Date();
    const selectedYear = year.length === 4 ? Number(year) : today.getFullYear() - 18;
    const selectedMonth = Number(month);
    const date = new Date(0);
    date.setUTCFullYear(selectedYear, selectedMonth >= 1 && selectedMonth <= 12 ? selectedMonth - 1 : 0, 1);
    setCalendar(date);
  }

  function moveMonth(by: number) {
    if (!calendar) return;
    const next = new Date(calendar);
    next.setUTCMonth(next.getUTCMonth() + by);

    if (next.getUTCFullYear() >= 0 && next.getUTCFullYear() <= 9999) setCalendar(next);
  }

  function chooseDay(number: number) {
    if (!calendar) return;
    const chosen = new Date(calendar);
    chosen.setUTCDate(number);
    onChange(chosen.toISOString().slice(0, 10));
    setCalendar(null);
  }

  const calendarLabel = calendar?.toLocaleDateString(undefined, {
    month: "long", year: "numeric", timeZone: "UTC",
  });
  const calendarMonth = calendar?.toISOString().slice(0, 7);
  const firstDay = calendar ? (calendar.getUTCDay() + 6) % 7 : 0;
  const nextMonth = calendar ? new Date(calendar) : null;
  nextMonth?.setUTCMonth(nextMonth.getUTCMonth() + 1, 0);

  const days = nextMonth?.getUTCDate() ?? 0;

  return (
    <View style={styles.field}>
      <Text style={paperStyles.label}>Date of birth</Text>
      <Text style={styles.hint}>Your profile shows your age.</Text>
      <View style={styles.row}>
        {parts.map((part) => (
          <View key={part.label} style={styles.part}>
            <Text style={styles.hint}>{part.label}</Text>
            <TextInput
              accessibilityLabel={`Birth ${part.label.toLowerCase()}`}
              autoComplete={Platform.OS === "web"
                ? part.autoComplete as TextInputProps["autoComplete"]
                : part.nativeAutoComplete}
              keyboardType="number-pad"
              maxLength={part.length}
              onChangeText={(text) => {
                const next = [...dateParts];
                next[part.index] = text.replace(/[^0-9]/g, "");
                onChange(next.some(Boolean) ? next.join("-") : "");

                if (!calendar || part.index === 2) return;

                const selectedMonth = Number(next[1]);
                const updated = new Date(calendar);
                if (next[0].length === 4) updated.setUTCFullYear(Number(next[0]));
                if (selectedMonth >= 1 && selectedMonth <= 12) updated.setUTCMonth(selectedMonth - 1);
                setCalendar(updated);
              }}
              placeholder={part.hint}
              placeholderTextColor={palette.muted}
              style={[paperStyles.input, styles.number]}
              value={dateParts[part.index]}
            />
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: Boolean(calendar) }}
        onPress={calendar ? () => setCalendar(null) : openCalendar}
        style={styles.calendarToggle}
      >
        <Ionicons name="calendar-outline" color={palette.blue} size={19} />
        <Text style={styles.link}>{calendar ? "Close calendar" : "Choose from calendar"}</Text>
      </Pressable>
      {calendar ? (
        <View style={[paperStyles.sheet, styles.calendar]}>
          <View style={styles.calendarHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} style={styles.monthButton}>
              <Ionicons name="chevron-back" color={palette.ink} size={20} />
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={paperStyles.label}>{calendarLabel}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => moveMonth(1)} style={styles.monthButton}>
              <Ionicons name="chevron-forward" color={palette.ink} size={20} />
            </Pressable>
          </View>
          <View style={styles.grid}>
            {weekdays.map((weekday) => (
              <Text key={weekday} style={[styles.cell, styles.weekday]}>{weekday}</Text>
            ))}
            {Array.from({ length: firstDay }, (_, index) => <View key={`blank-${index}`} style={styles.cell} />)}
            {Array.from({ length: days }, (_, index) => {
              const number = index + 1;
              const selected = calendarMonth === `${year}-${month.padStart(2, "0")}` && number === Number(day);

              return (
                <Pressable
                  key={number}
                  accessibilityRole="button"
                  accessibilityLabel={`${number}, ${calendarLabel}`}
                  accessibilityState={{ selected }}
                  onPress={() => chooseDay(number)}
                  style={[styles.cell, styles.day, selected && styles.selectedDay]}
                >
                  <Text style={selected ? styles.selectedDayText : paperStyles.label}>{number}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    </View>
  );
}
