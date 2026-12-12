/**
 * RegisterScreen
 * Creates a new PageTurner account via POST /api/auth/register, validates inputs,
 * handles duplicate email (409) errors, and automatically logs in to obtain JWT.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import Header from '../components/Header';
import ApiConfigModal from '../components/ApiConfigModal';
import { showMessage } from '../utils/alert';

export const RegisterScreen = ({ navigation }) => {
  const { register, login, authError, setAuthError, apiUrl } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientError, setClientError] = useState('');
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  const validate = () => {
    setClientError('');
    setAuthError(null);

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setClientError('Name must be at least 2 characters long.');
      return false;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setClientError('Email address is required.');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setClientError('Please enter a valid email address.');
      return false;
    }

    if (!password || password.length < 6) {
      setClientError('Password must be at least 6 characters long.');
      return false;
    }

    if (password !== confirmPassword) {
      setClientError('Passwords do not match.');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);

      try {
        await login(email.trim(), password);
      } catch {
        showMessage(
          'Account Created!',
          'Your PageTurner account was created successfully. Please sign in.',
          () => navigation.navigate('Login')
        );
      }
    } catch {
      // Error surfaced via authError in AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedError = clientError || authError;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <Header title="Create Account" navigation={navigation} canGoBack showCart={false} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroSection}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-add" size={32} color={colors.primary} />
            </View>
            <Text style={styles.heroTitle}>Join PageTurner</Text>
            <Text style={styles.heroSubtitle}>
              Create your reader account to sign in with JWT and manage bookstore items.
            </Text>
          </View>

          <View style={styles.formCard}>
            {displayedError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{displayedError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Full Name</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={18} color={colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Brahmi Abbes"
                  placeholderTextColor={colors.textLight}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (clientError) setClientError('');
                  }}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={18} color={colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="reader@pageturner.com"
                  placeholderTextColor={colors.textLight}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (clientError) setClientError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password (min. 6 characters)</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Create a strong password"
                  placeholderTextColor={colors.textLight}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (clientError) setClientError('');
                  }}
                  secureTextEntry={!showPassword}
                  editable={!isSubmitting}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textLight}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm your password"
                  placeholderTextColor={colors.textLight}
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val);
                    if (clientError) setClientError('');
                  }}
                  secureTextEntry={!showPassword}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
              onPress={handleRegister}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Already have an account?</Text>
              <TouchableOpacity
                onPress={() => {
                  setClientError('');
                  setAuthError(null);
                  navigation.navigate('Login');
                }}
              >
                <Text style={styles.switchLink}> Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.serverInfoBox}
            onPress={() => setIsApiModalOpen(true)}
            activeOpacity={0.75}
          >
            <Ionicons name="server-outline" size={14} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.serverInfoText} numberOfLines={1}>
              API: {apiUrl}
            </Text>
            <Text style={styles.serverEditLink}> • Edit</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <ApiConfigModal
        visible={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroTitle: {
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  heroSubtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadows.card,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: typography.xs,
    color: colors.danger,
    flex: 1,
    lineHeight: 16,
  },
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.text,
    height: '100%',
  },
  eyeButton: {
    padding: spacing.xs,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: typography.md,
    fontWeight: typography.bold,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  switchText: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  switchLink: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.bold,
  },
  serverInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignSelf: 'center',
  },
  serverInfoText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    maxWidth: 220,
  },
  serverEditLink: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.bold,
  },
});

export default RegisterScreen;
