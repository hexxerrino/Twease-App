import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ActivityIndicator,
  TouchableOpacityProps 
} from 'react-native';

import { palette } from '@/components/palette';

interface AuthButtonProps extends TouchableOpacityProps {
  title: string;
  isLoading?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
}

const AuthButton: React.FC<AuthButtonProps> = ({ 
  title, 
  isLoading = false, 
  variant = 'primary',
  disabled,
  style,
  ...props 
}) => {
  const getButtonStyle = () => {
    switch (variant) {
      case 'secondary':
        return styles.secondaryButton;
      case 'outline':
        return styles.outlineButton;
      default:
        return styles.primaryButton;
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'outline':
        return styles.outlineButtonText;
      default:
        return styles.buttonText;
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ busy: isLoading, disabled: disabled || isLoading }}
      style={[
        styles.button,
        getButtonStyle(),
        disabled && styles.disabledButton,
        style
      ]}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'outline' ? palette.red : palette.field} />
      ) : (
        <Text style={[getTextStyle(), disabled && styles.disabledText]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    paddingVertical: 9,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  primaryButton: {
    backgroundColor: palette.red,
  },
  secondaryButton: {
    backgroundColor: palette.blue,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: palette.red,
  },
  buttonText: {
    color: palette.field,
    fontSize: 16,
    fontWeight: '600',
  },
  outlineButtonText: {
    color: palette.red,
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: palette.canvas,
    borderColor: palette.canvas,
  },
  disabledText: {
    color: palette.muted,
  },
});

export default AuthButton;
