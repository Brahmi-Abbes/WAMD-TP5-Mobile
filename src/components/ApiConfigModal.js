/**
 * ApiConfigModal Component
 * Lets the user adjust and test the backend API Base URL at runtime
 * (Physical Phone LAN IP, Android Emulator 10.0.2.2, or localhost) without rebuilding.
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { API_PRESETS, DEFAULT_API_URL, HOST_LAN_IP, BACKEND_PORT } from '../constants/config';
import { normalizeApiUrl, isLoopbackApiUrl } from '../utils/url';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { showMessage } from '../utils/alert';

export const ApiConfigModal = ({ visible, onClose, onSaved }) => {
  const { apiUrl, setApiBaseUrlOverride, resetApiBaseUrl } = useAuth();
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (visible) {
      setUrlInput(apiUrl);
    }
  }, [visible, apiUrl]);

  const handleSaveAndTest = async () => {
    const normalized = normalizeApiUrl(urlInput, BACKEND_PORT);
    if (!normalized) {
      showMessage(
        'Invalid URL',
        'Please enter a valid host or URL such as 127.0.0.1, http://127.0.0.1:3000/api, or your PC LAN IP.'
      );
      return;
    }

    setUrlInput(normalized);
    setTesting(true);
    const reachable = await setApiBaseUrlOverride(normalized);
    setTesting(false);

    if (onSaved) onSaved(normalized, reachable);

    if (reachable) {
      showMessage('Connected', `Successfully reached PageTurner backend at:\n${normalized}`);
      onClose();
    } else {
      const loopback = isLoopbackApiUrl(normalized);
      showMessage(
        'Endpoint Saved (Not Reachable Yet)',
        loopback
          ? `Saved URL:\n${normalized}\n\nVerify:\n1. Express backend is running on port ${BACKEND_PORT}.\n2. Run "adb reverse tcp:${BACKEND_PORT} tcp:${BACKEND_PORT}" for USB debugging.`
          : `Saved URL:\n${normalized}\n\nVerify:\n1. Express backend is running (npm start).\n2. Your phone and PC are on the same Wi-Fi network.\n3. Windows Firewall allows port ${BACKEND_PORT}.`
      );
      onClose();
    }
  };

  const handleReset = async () => {
    setTesting(true);
    await resetApiBaseUrl();
    setTesting(false);
    setUrlInput(DEFAULT_API_URL);
    if (onSaved) onSaved(DEFAULT_API_URL, true);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Backend API Endpoint</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Configure the Express REST API address. For USB debugging, use 127.0.0.1 with "adb reverse tcp:3000 tcp:3000". For Wi-Fi Expo Go, use your PC's LAN IP.
          </Text>

          <TextInput
            style={styles.input}
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder={API_PRESETS.USB_DEVICE}
            placeholderTextColor={colors.textLight}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />

          <Text style={styles.presetsLabel}>Quick Presets:</Text>
          <View style={styles.presetsContainer}>
            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => setUrlInput(API_PRESETS.USB_DEVICE)}
            >
              <Text style={styles.presetChipTitle}>Physical Phone via USB (adb reverse)</Text>
              <Text style={styles.presetChipUrl}>{API_PRESETS.USB_DEVICE}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => setUrlInput(API_PRESETS.LAN_DEVICE)}
            >
              <Text style={styles.presetChipTitle}>Physical Phone (Host Wi-Fi LAN)</Text>
              <Text style={styles.presetChipUrl}>{API_PRESETS.LAN_DEVICE}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => setUrlInput(API_PRESETS.ANDROID_EMULATOR)}
            >
              <Text style={styles.presetChipTitle}>Android Studio Emulator</Text>
              <Text style={styles.presetChipUrl}>{API_PRESETS.ANDROID_EMULATOR}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => setUrlInput(API_PRESETS.LOCALHOST)}
            >
              <Text style={styles.presetChipTitle}>Web Browser / iOS Simulator</Text>
              <Text style={styles.presetChipUrl}>{API_PRESETS.LOCALHOST}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>
            Detected Host LAN IP: {HOST_LAN_IP} (check with ipconfig if Wi-Fi changes)
          </Text>

          <View style={styles.buttonsRow}>
            <TouchableOpacity style={styles.btnReset} onPress={handleReset} disabled={testing}>
              <Text style={styles.btnResetText}>Reset Default</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnCancel} onPress={onClose} disabled={testing}>
              <Text style={styles.btnCancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnSave, testing && { opacity: 0.7 }]}
              onPress={handleSaveAndTest}
              disabled={testing}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.btnSaveText}>Save & Test</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 27, 24, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 400,
    ...shadows.modal,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  subtitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    fontSize: typography.sm,
    color: colors.text,
    marginBottom: spacing.md,
  },
  presetsLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: typography.bold,
    marginBottom: spacing.xs,
  },
  presetsContainer: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  presetChip: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  presetChipTitle: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  presetChipUrl: {
    fontSize: 10,
    color: colors.primary,
    marginTop: 1,
  },
  hint: {
    fontSize: 10,
    color: colors.textLight,
    marginBottom: spacing.lg,
    fontStyle: 'italic',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.sm,
  },
  btnReset: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginRight: 'auto',
  },
  btnResetText: {
    fontSize: typography.xs,
    color: colors.danger,
    fontWeight: typography.semibold,
  },
  btnCancel: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  btnCancelText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  btnSave: {
    backgroundColor: colors.primary,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: borderRadius.sm,
    minWidth: 94,
    alignItems: 'center',
  },
  btnSaveText: {
    fontSize: typography.xs,
    color: '#ffffff',
    fontWeight: typography.bold,
  },
});

export default ApiConfigModal;
