import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

import { palette, paperStyles } from "@/components/palette";

type Shape = "form" | "deck" | "list" | "conversation";

export function ScreenSkeleton({
  label, shape, style,
}: { label: string; shape: Shape; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityRole="progressbar"
      pointerEvents="none"
      style={[styles.root, (shape === "deck" || shape === "conversation") && styles.fill, style]}
    >
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={shape === "deck" || shape === "conversation" ? styles.fill : undefined}>
        {shape === "form" ? (
          <View style={[paperStyles.sheet, styles.form]}>
            <Bar width="44%" height={17} />
            {["27%", "19%", "31%", "25%"].map((width) => (
              <View key={width} style={styles.field}>
                <Bar width={width as DimensionValue} height={10} />
                <Bar height={44} />
              </View>
            ))}
          </View>
        ) : shape === "deck" ? (
          <>
            <View style={[paperStyles.sheet, styles.card]}>
              <Bar height={146} />
              <Bar width="43%" height={21} />
              <Bar width="25%" height={11} />
              <Bar width="73%" height={13} />
            </View>
            <View style={styles.actions}>
              <Bar width={48} height={48} radius={24} />
              <Bar width={48} height={48} radius={24} />
            </View>
          </>
        ) : shape === "list" ? (
          <View style={styles.list}>
            {["46%", "38%", "52%"].map((width) => (
              <View key={width} style={[paperStyles.sheet, styles.row]}>
                <Bar width={39} height={39} />
                <View style={styles.rowText}>
                  <Bar width={width as DimensionValue} height={13} />
                  <Bar width="67%" height={10} />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.thread}>
            <Bar width="54%" height={40} />
            <Bar width="44%" height={48} style={styles.reply} />
            <Bar width="62%" height={38} />
            <Bar height={45} style={styles.composer} />
          </View>
        )}
      </View>
    </View>
  );
}

function Bar({ width = "100%", height, radius = 4, style }: {
  width?: DimensionValue; height: number; radius?: number; style?: ViewStyle;
}) {
  return <View style={[styles.bar, { width, height, borderRadius: radius }, style]} />;
}

const styles = StyleSheet.create({
  root: { minWidth: 0 },
  fill: { flex: 1 },
  bar: { backgroundColor: "#E6D3BE" },
  form: { padding: 18, gap: 17 },
  field: { gap: 8 },
  card: { flex: 1, padding: 14, gap: 15 },
  actions: { flexDirection: "row", justifyContent: "center", gap: 24, marginTop: 12, marginBottom: 8 },
  list: { gap: 10, paddingVertical: 5 },
  row: { padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  rowText: { flex: 1, gap: 9 },
  thread: { flex: 1, justifyContent: "flex-end", padding: 14, gap: 10 },
  reply: { alignSelf: "flex-end", backgroundColor: palette.blueWash },
  composer: { marginTop: 8 },
});
