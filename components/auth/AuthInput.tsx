import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInputProps
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { palette } from '@/components/palette';

interface AuthInputProps extends TextInputProps {
  label: string;
  error?: string;
  icon?: string;
  isPassword?: boolean;
}

const AuthInput: React.FC<AuthInputProps> = ({
  label,
  error,
  icon,
  isPassword = false,
  style,
  multiline,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[
        styles.inputContainer,
        multiline && styles.multiline,
        isFocused && styles.focusedInput,
        error ? styles.errorInput : null
      ]}>
        {icon && (
          <Ionicons
            name={icon as any}
            size={20}
            color={isFocused ? palette.red : palette.muted}
            style={styles.icon}
          />
        )}
        <TextInput
          accessibilityLabel={label}
          multiline={multiline}
          style={[styles.input, multiline && styles.multiline, style]}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isPassword && !showPassword}
          placeholderTextColor={palette.muted}
          {...props}
        />
        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={palette.muted}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
    color: palette.ink,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.outline,
    borderRadius: 4,
    backgroundColor: palette.field,
    minHeight: 50,
  },
  multiline: {
    height: "auto",
  },
  focusedInput: {
    borderColor: palette.blue,
    backgroundColor: palette.field,
  },
  errorInput: {
    borderColor: palette.red,
  },
  input: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 12,
    fontSize: 16,
    color: palette.ink,
  },
  icon: {
    marginLeft: 12,
  },
  eyeIcon: {
    padding: 10,
  },
  errorText: {
    color: palette.red,
    fontSize: 12,
    marginTop: 4,
  },
});

export default AuthInput;
