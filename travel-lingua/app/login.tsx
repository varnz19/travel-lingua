import React, { useContext, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Plane,
  User,
} from 'lucide-react-native';
import { ProfileContext } from '../context/ProfileContext';
import { TravelTheme } from '../constants/TravelTheme';
import { AnimatedPressable } from '../components/AnimatedPressable';
import {
  GeoDecorator,
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../components/GeometricShapes';
import { HapticsManager } from '../utils/HapticsManager';

const T = TravelTheme.colors;

export default function LoginScreen() {
  const router = useRouter();
  const { login, signup } = useContext(ProfileContext);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    HapticsManager.medium();
    setErrorMessage('');

    const cleanUser = usernameInput.trim();
    const cleanPass = passwordInput.trim();

    if (!cleanUser || !cleanPass) {
      const msg = 'Please enter your email or username and password.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
      return;
    }

    if (cleanPass.length < 8) {
      const msg = 'Password must be at least 8 characters.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') Alert.alert('Invalid Password', msg);
      return;
    }

    const res = await login(cleanUser, cleanPass);
    if (res && res.success) {
      HapticsManager.success();
      setTimeout(() => router.replace('/(tabs)'), 50);
    } else {
      const msg = res?.error || 'Invalid credentials.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Login Failed', msg);
      }
    }
  };

  const handleGoogleLogin = async () => {
    HapticsManager.medium();
    await signup(
      {
        phoneNumber: '',
        email: 'traveler@google.com',
        name: 'Google Traveler',
        username: 'googletraveler',
        password: 'GooglePass2026!',
        learningLanguage: 'Japanese',
      },
      {}
    );
    setTimeout(() => router.replace('/(tabs)'), 50);
  };

  return (
    <SafeAreaView style={styles.container}>
      <GeometricCanvas>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.innerContainer}>
              <View style={styles.brandBlock}>
                <GeoDecorator variant="auth" />
                <GeometricBadgeTile index={0} size={56}>
                  <Plane size={25} color={T.slate} strokeWidth={2.5} />
                </GeometricBadgeTile>
                <Text style={styles.brandName}>Travel·Lingua</Text>
                <View style={{ marginTop: 8 }}>
                  <StickerBadge
                    label="SPEAK CONFIDENTLY ABROAD"
                    bg={T.mint}
                    tilt={-1.5}
                  />
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Welcome back</Text>
                <Text style={styles.cardSubtitle}>
                  Sign in to continue your daily phrases, offline packs, and translator.
                </Text>

                {!!errorMessage && (
                  <View style={styles.errorBanner}>
                    <AlertCircle size={16} color={T.slate} strokeWidth={2.5} />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>EMAIL OR USERNAME</Text>
                  <View style={styles.inputBox}>
                    <User size={17} color={T.slate} strokeWidth={2.3} />
                    <TextInput
                      style={styles.input}
                      placeholder="you@example.com"
                      value={usernameInput}
                      onChangeText={(t) => {
                        setUsernameInput(t);
                        setErrorMessage('');
                      }}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>PASSWORD</Text>
                  <View style={styles.inputBox}>
                    <Lock size={17} color={T.slate} strokeWidth={2.3} />
                    <TextInput
                      style={styles.input}
                      placeholder="Minimum 8 characters"
                      value={passwordInput}
                      onChangeText={(t) => {
                        setPasswordInput(t);
                        setErrorMessage('');
                      }}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={{ padding: 4 }}
                    >
                      {showPassword ? (
                        <EyeOff size={17} color={T.slate} strokeWidth={2.3} />
                      ) : (
                        <Eye size={17} color={T.slate} strokeWidth={2.3} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <AnimatedPressable style={styles.primaryBtn} onPress={handleLogin}>
                  <Text style={styles.primaryBtnText}>Sign In</Text>
                  <View style={styles.arrowCircle}>
                    <ArrowRight size={14} color={T.slate} strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerLabel}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>

                <AnimatedPressable style={styles.secondaryBtn} onPress={handleGoogleLogin}>
                  <Globe size={17} color={T.slate} strokeWidth={2.4} />
                  <Text style={styles.secondaryBtnText}>Continue with Google</Text>
                </AnimatedPressable>

                <View style={styles.footerLinkRow}>
                  <Text style={styles.footerMuted}>New traveler? </Text>
                  <TouchableOpacity
                    style={styles.registerPill}
                    onPress={() => router.push('/signup')}
                  >
                    <Text style={styles.footerLink}>Create Account →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: T.white,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  brandName: {
    fontSize: 28,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.5,
    marginTop: 10,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 26,
    padding: 24,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popLg,
  },
  cardTitle: {
    fontSize: 24,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 19,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.coralSoft,
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 13,
    height: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 9,
    marginTop: 6,
    ...TravelTheme.shadows.button,
  },
  primaryBtnText: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  arrowCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.yellow,
    borderWidth: 1.8,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E2E8F0',
  },
  dividerLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  footerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 5,
  },
  footerMuted: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  registerPill: {
    backgroundColor: T.violetSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  footerLink: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
});
