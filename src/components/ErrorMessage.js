/**
 * ErrorMessage Component
 * Displays network or API errors with Retry and optional Server Settings actions.
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../constants/theme';

export const ErrorMessage = ({
  error,
  onRetry,
  title = 'Unable to Load Data',
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Ionicons name="alert-circle-outline" size={38} color={colors.danger} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{error || 'An unexpected error occurred.'}</Text>

      <View style={styles.actionsRow}>
        {onRetry ? (
          <TouchableOpacity style={styles.retryButton} onPress={onRetry} activeOpacity={0.8}>
            <Ionicons name="refresh" size={16} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        ) : null}

        {secondaryActionLabel && onSecondaryAction ? (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onSecondaryAction}
            activeOpacity={0.8}
          >
            <Ionicons name="settings-outline" size={15} color={colors.primary} style={{ marginRight: 5 }} />
            <Text style={styles.secondaryText}>{secondaryActionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: borderRadius.md,
    padding: spacing.xl,
    margin: spacing.lg,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.danger,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  message: {
    fontSize: typography.sm,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  retryText: {
    color: '#ffffff',
    fontSize: typography.sm,
    fontWeight: typography.semibold,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  secondaryText: {
    color: colors.primary,
    fontSize: typography.sm,
    fontWeight: typography.semibold,
  },
});

export default ErrorMessage;
