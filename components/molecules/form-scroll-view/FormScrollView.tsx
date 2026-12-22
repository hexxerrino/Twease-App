import { useIsFocused } from "expo-router";
import { useLayoutEffect } from "react";
import { Platform, ScrollView, type ScrollViewProps } from "react-native";
import { KeyboardAwareScrollView, KeyboardProvider, useKeyboardController } from "react-native-keyboard-controller";

export function FormScrollView(props: ScrollViewProps) {
  if (Platform.OS === "web") return <ScrollView keyboardShouldPersistTaps="handled" {...props} />;

  return (
    <KeyboardProvider enabled={false} preload={false}>
      <NativeFormScrollView {...props} />
    </KeyboardProvider>
  );
}

function NativeFormScrollView(props: ScrollViewProps) {
  const focused = useIsFocused();
  const { setEnabled } = useKeyboardController();

  // Stack screens can stay mounted offscreen, including during route prefetching.
  useLayoutEffect(() => {
    setEnabled(focused);
  }, [focused, setEnabled]);

  return (
    <KeyboardAwareScrollView
      enabled={focused}
      bottomOffset={24}
      disableScrollOnKeyboardHide
      keyboardShouldPersistTaps="handled"
      {...props}
    />
  );
}
