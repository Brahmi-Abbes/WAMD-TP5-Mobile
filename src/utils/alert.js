/**
 * Cross-platform alert & confirmation helpers
 * Uses native Alert.alert on Android/iOS and falls back to window.alert/confirm on Web.
 */

import { Alert, Platform } from 'react-native';

export const showMessage = (title, message, onOk) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    if (onOk) onOk();
    return;
  }
  Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
};

export const showConfirm = (title, message, confirmLabel, onConfirm, destructive = false) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
};
