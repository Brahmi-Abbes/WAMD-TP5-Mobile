/**
 * ProfileScreen
 * Displays authenticated user profile fetched from GET /api/auth/me (JWT protected),
 * token session details, backend endpoint settings, live health check, and Sign Out.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { APP_INFO } from '../constants/config';
import Header from '../components/Header';
import ApiConfigModal from '../components/ApiConfigModal';
import { showConfirm, showMessage } from '../utils/alert';

export const ProfileScreen = ({ navigation }) => {
  const {
    user,
    isAuthenticated,
    logout,
    refreshUser,
    apiUrl,
    serverHealth,
    checkServerStatus,
  } = useAuth();

  const [isUrlModalVisible, setIsUrlModalVisible] = useState(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [isVerifyingSession, setIsVerifyingSession] = useState(false);

  const handleLogout = () => {
    showConfirm(
      'Sign Out',
      'Are you sure you want to sign out of PageTurner?',
      'Sign Out',
      async () => {
        await logout();
      },
      true
    );
  };

  const handleVerifyJwtProfile = async () => {
    setIsVerifyingSession(true);
    const profile = await refreshUser();
    setIsVerifyingSession(false);
    if (profile) {
      showMessage(
        'JWT Session Verified',
        `GET /api/auth/me succeeded!\nSigned in as: ${profile.name} (${profile.email})`
      );
    } else {
      showMessage('Session Check Failed', 'Could not verify token with /api/auth/me.');
    }
  };

  const handleTestConnection = async () => {
    setIsCheckingHealth(true);
    const reachable = await checkServerStatus();
    setIsCheckingHealth(false);
    if (reachable) {
      showMessage('Connection Successful', `Connected to PageTurner API at:\n${apiUrl}`);
    } else {
      showMessage(
        'Connection Failed',
        `Could not reach ${apiUrl}.\n\nEnsure:\n1. Backend server is running (npm start)\n2. Phone & PC share the same Wi-Fi network\n3. LAN IP matches your PC's Wi-Fi IP`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <Header title="Account & Settings" navigation={navigation} showCart />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isAuthenticated && user ? (
          <View style={styles.userCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitial}>
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <View style={styles.readerBadge}>
                <Ionicons name="shield-checkmark" size={12} color={colors.success} style={{ marginRight: 4 }} />
                <Text style={styles.readerBadgeText}>Verified Reader Account</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIconCircle}>
              <Ionicons name="person-outline" size={32} color={colors.primary} />
            </View>
            <Text style={styles.guestTitle}>Guest Reader</Text>
            <Text style={styles.guestSubtitle}>
              Sign in or create an account to use JWT-protected actions and manage books.
            </Text>
            <View style={styles.guestActions}>
              <TouchableOpacity
                style={styles.signInButton}
                onPress={() => navigation.navigate('Login')}
              >
                <Text style={styles.signInText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.registerButton}
                onPress={() => navigation.navigate('Register')}
              >
                <Text style={styles.registerText}>Register</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {isAuthenticated && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>JWT Authentication & Security</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Token Storage</Text>
              <Text style={styles.infoValue}>Expo SecureStore</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Authorization</Text>
              <Text style={styles.infoValue}>Bearer JWT Header</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Catalog Permissions</Text>
              <Text style={[styles.infoValue, { color: colors.success }]}>Create / Edit / Delete</Text>
            </View>

            <TouchableOpacity
              style={styles.verifyBtn}
              onPress={handleVerifyJwtProfile}
              disabled={isVerifyingSession}
            >
              <Ionicons name="key-outline" size={15} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.verifyBtnText}>
                {isVerifyingSession ? 'Verifying JWT...' : 'Verify Session (/api/auth/me)'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Backend API Configuration</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Active Endpoint</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {apiUrl}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Server Health</Text>
            <View style={styles.healthStatus}>
              <View
                style={[
                  styles.healthDot,
                  {
                    backgroundColor:
                      serverHealth?.reachable === true
                        ? colors.success
                        : serverHealth?.reachable === false
                        ? colors.danger
                        : colors.warning,
                  },
                ]}
              />
              <Text
                style={[
                  styles.healthText,
                  {
                    color:
                      serverHealth?.reachable === true
                        ? colors.success
                        : serverHealth?.reachable === false
                        ? colors.danger
                        : colors.textMuted,
                  },
                ]}
              >
                {serverHealth?.reachable === true
                  ? 'Operational'
                  : serverHealth?.reachable === false
                  ? 'Unreachable'
                  : 'Checking...'}
              </Text>
            </View>
          </View>

          <View style={styles.apiButtonRow}>
            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={handleTestConnection}
              disabled={isCheckingHealth}
            >
              <Ionicons name="pulse" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={styles.btnSecondaryText}>
                {isCheckingHealth ? 'Testing...' : 'Test Connection'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={() => setIsUrlModalVisible(true)}
            >
              <Ionicons name="settings-outline" size={16} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.btnPrimaryText}>Change Endpoint</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isAuthenticated && (
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} style={{ marginRight: 8 }} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        )}

        <View style={styles.versionFooter}>
          <Text style={styles.versionText}>
            {APP_INFO.name} Mobile v{APP_INFO.version} ({APP_INFO.course})
          </Text>
          <Text style={styles.versionSubtext}>
            {APP_INFO.studentName} • React Native & Expo Go
          </Text>
        </View>
      </ScrollView>

      <ApiConfigModal
        visible={isUrlModalVisible}
        onClose={() => setIsUrlModalVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarInitial: {
    color: '#ffffff',
    fontSize: typography.xl,
    fontWeight: typography.bold,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  userEmail: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 6,
  },
  readerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.successBorder,
  },
  readerBadgeText: {
    fontSize: 10,
    color: colors.success,
    fontWeight: typography.semibold,
  },
  guestCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  guestIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  guestTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: 4,
  },
  guestSubtitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.md,
    maxWidth: 260,
  },
  guestActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  signInButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  signInText: {
    color: '#ffffff',
    fontSize: typography.sm,
    fontWeight: typography.bold,
  },
  registerButton: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  registerText: {
    color: colors.text,
    fontSize: typography.sm,
    fontWeight: typography.semibold,
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.subtle,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    paddingBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  infoValue: {
    fontSize: typography.xs,
    color: colors.text,
    fontWeight: typography.semibold,
    maxWidth: 215,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  verifyBtnText: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.semibold,
  },
  healthStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  healthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  healthText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
  },
  apiButtonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  btnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  btnSecondaryText: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.semibold,
  },
  btnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  btnPrimaryText: {
    fontSize: typography.xs,
    color: '#ffffff',
    fontWeight: typography.semibold,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
  },
  logoutText: {
    color: colors.danger,
    fontSize: typography.md,
    fontWeight: typography.bold,
  },
  versionFooter: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  versionText: {
    fontSize: typography.xs,
    color: colors.textLight,
    fontWeight: typography.medium,
  },
  versionSubtext: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 2,
  },
});

export default ProfileScreen;
