import { useRef, useState } from "react";
import { Platform, Text, TextInput, View, type GestureResponderEvent } from "react-native";

import { paperStyles } from "@/components/palette";

import { styles } from "./styles";

export const MIN_AGE = 18;
export const MAX_AGE = 100;
const INSET = 15;
type End = "min" | "max";

interface AgeRangeFieldProps {
  min: string;
  max: string;
  onChangeMin: (value: string) => void;
  onChangeMax: (value: string) => void;
}

function clamp(age: number, min: number, max: number) {
  return Math.min(max, Math.max(min, age));
}

export function AgeRangeField({ min, max, onChangeMin, onChangeMax }: AgeRangeFieldProps) {
  const [width, setWidth] = useState(0);
  const drag = useRef<{
    origin: number;
    start: number;
    end: End | null;
    low: number;
    high: number;
    width: number;
  } | null>(null);
  const upper = clamp(Number(max) || MAX_AGE, MIN_AGE, MAX_AGE);
  const lower = clamp(Number(min) || MIN_AGE, MIN_AGE, upper);
  const trackWidth = Math.max(0, width - INSET * 2);

  function ageAt(x: number, activeWidth: number) {
    return clamp(Math.round(MIN_AGE + ((x - INSET) / activeWidth) * (MAX_AGE - MIN_AGE)), MIN_AGE, MAX_AGE);
  }

  function startDrag({ nativeEvent }: GestureResponderEvent) {
    const origin = nativeEvent.locationX;
    const age = ageAt(origin, trackWidth);
    const minDistance = Math.abs(age - lower);
    const maxDistance = Math.abs(age - upper);
    const end = minDistance === maxDistance
      ? null
      : minDistance < maxDistance ? "min" : "max";
    drag.current = { origin, start: nativeEvent.pageX, end, low: lower, high: upper, width: trackWidth };
  }

  function moveDrag({ nativeEvent }: GestureResponderEvent, released = false) {
    const current = drag.current;
    if (!current) return;

    const delta = nativeEvent.pageX - current.start;
    const age = ageAt(current.origin + delta, current.width);
    if (delta || (released && (current.low !== current.high || age !== current.low))) {
      current.end ??= (delta || age - current.low) < 0 ? "min" : "max";

      if (current.end === "min") onChangeMin(String(Math.min(age, current.high)));
      else onChangeMax(String(Math.max(age, current.low)));
    }

    if (released) drag.current = null;
  }

  const position = (age: number) => ((age - MIN_AGE) / (MAX_AGE - MIN_AGE)) * trackWidth;
  const lowX = position(lower);
  const highX = position(upper);

  return (
    <View style={styles.container}>
      <Text style={paperStyles.label}>Age range</Text>
      <Text style={styles.hint}>Drag the handles or enter ages from {MIN_AGE} to {MAX_AGE}.</Text>
      <View
        onStartShouldSetResponder={() => trackWidth > 0}
        onResponderGrant={startDrag}
        onResponderMove={moveDrag}
        onResponderRelease={(event) => moveDrag(event, true)}
        onResponderTerminate={() => { drag.current = null; }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={[styles.gestureArea, Platform.OS === "web" && { touchAction: "pan-y" }]}
      >
        <View pointerEvents="none" style={[styles.track, { marginHorizontal: INSET }]}>
          <View style={[styles.selection, { left: lowX, width: highX - lowX }]} />
          <View style={[styles.handle, { left: lowX - 11 }]} />
          <View style={[styles.handle, { left: highX - 11 }]} />
        </View>
      </View>
      <View style={styles.values}>
        <View style={styles.value}>
          <Text style={styles.hint}>Min age</Text>
          <TextInput
            accessibilityLabel="Minimum age"
            keyboardType="number-pad"
            maxLength={3}
            onChangeText={(text) => onChangeMin(text.replace(/[^0-9]/g, ""))}
            style={[paperStyles.input, styles.input]}
            value={min}
          />
        </View>
        <View style={styles.value}>
          <Text style={styles.hint}>Max age</Text>
          <TextInput
            accessibilityLabel="Maximum age"
            keyboardType="number-pad"
            maxLength={3}
            onChangeText={(text) => onChangeMax(text.replace(/[^0-9]/g, ""))}
            style={[paperStyles.input, styles.input]}
            value={max}
          />
        </View>
      </View>
    </View>
  );
}
