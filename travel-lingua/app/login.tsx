import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ProfileContext } from '../context/ProfileContext';
import { TravelTheme } from '../constants/TravelTheme';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge, GeoDecorator } from '../components/GeometricShapes';
import { HapticsManager } from '../utils/HapticsManager';
import {
  Plane,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Globe,
  Sparkles,
} from 'lucide-react-native';

const T = TravelTheme.colors;

export default function LoginScreen() {
  const router = useRouter();
  const { login, signup, isLoggedIn } = useContext(ProfileContext);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isLoggedIn) {
      router.replace('/(tabs)');
    }
  }, [isLoggedIn]);

  const handleLogin = async () => {
    setErrorMessage('');
    const usr = usernameInput.trim();
    const pwd = passwordInput.trim();

    if (!usr || !pwd) {
      const msg = 'Please enter both username/email and password.';
      setErrorMessage(msg);
      HapticsManager.light();
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
      return;
    }

    if (pwd.length < 8) {
      const msg = 'Password must be at least 8 characters long.';
      setErrorMessage(msg);
      HapticsManager.light();
      if (Platform.OS !== 'web') Alert.alert('Invalid Password', msg);
      return;
    }

    const result = await login(usr, pwd);

    if (result && result.success) {
      HapticsManager.success();
      setTimeout(() => router.replace('/(tabs)'), 50);
    } else {
      HapticsManager.light();
      const msg = result?.error || 'Invalid credentials. Please verify your email and password.';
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
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.innerContainer}>
              <View style={styles.brandContainer}>
                <GeoDecorator variant="auth" />
                <View style={styles.logoTile}>
                  <Plane size={28} color={T.slate} strokeWidth={2.5} />
                </View>
                <Text style={styles.brandTitle}>Travel·Lingua</Text>
                <View style={{ marginTop: 8 }}>
                  <StickerBadge
                    label="PRE-TRIP SURVIVAL • PASSPORT READY"
                    bg={T.pink}
                    textColor={T.slate}
                    tilt={-2}
                    icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
                  />
                </View>
              </View>

              <View style={styles.card}>
                <View style={styles.cardTopAccent} />

                <View style={styles.cardHeader}>
                  <StickerBadge label="PASSENGER LOGIN" bg={T.mint} tilt={1.5} />
                  <Text style={styles.cardTitle}>Welcome Back!</Text>
                  <Text style={styles.cardSubtitle}>
                    Sign in to unlock your destination phrases, voice translator & trip kit.
                  </Text>
                </View>

                {!!errorMessage && (
                  <View style={styles.errorBanner}>
                    <AlertCircle size={18} color={T.slate} strokeWidth={2.4} style={{ marginRight: 8 }} />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>EMAIL OR USERNAME</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.violetSoft }]}>
                      <User size={16} color={T.slate} strokeWidth={2.4} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your email or username"
                      value={usernameInput}
                      onChangeText={(text) => {
                        setUsernameInput(text);
                        setErrorMessage('');
                      }}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>PASSWORD</Text>
                    <View style={styles.hintPill}>
                      <Text style={styles.passwordHint}>8+ chars</Text>
                    </View>
                  </View>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.yellowSoft }]}>
                      <Lock size={16} color={T.slate} strokeWidth={2.4} />
                    </View>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="•••••••• (min 8 chars)"
                      value={passwordInput}
                      onChangeText={(text) => {
                        setPasswordInput(text);
                        setErrorMessage('');
                      }}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.eyeIcon}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={T.slate} strokeWidth={2.2} />
                      ) : (
                        <Eye size={18} color={T.slate} strokeWidth={2.2} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <AnimatedPressable style={styles.loginBtn} onPress={handleLogin}>
                  <Text style={styles.loginBtnText}>Log In to Flight Prep</Text>
                  <View style={styles.btnArrowCircle}>
                    <ArrowRight size={15} color={T.slate} strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <View style={styles.dividerDot}>
                    <Text style={styles.dividerText}>OR</Text>
                  </View>
                  <View style={styles.dividerLine} />
                </View>

                <AnimatedPressable style={styles.googleBtn} onPress={handleGoogleLogin}>
                  <Globe size={18} color={T.slate} strokeWidth={2.4} style={{ marginRight: 8 }} />
                  <Text style={styles.googleBtnText}>Continue with Google</Text>
                </AnimatedPressable>

                <View style={styles.linkContainer}>
                  <Text style={styles.linkText}>New traveler? </Text>
                  <TouchableOpacity
                    style={styles.registerPill}
                    onPress={() => router.push('/signup')}
                  >
                    <Text style={styles.linkAction}>Register Trip →</Text>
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
    backgroundColor: T.cream,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 8,
    position: 'relative',
  },
  logoTile: {
    width: 64,
    height: 64,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    marginBottom: 12,
    transform: [{ rotate: '-3deg' }],
    ...TravelTheme.shadows.popMd,
  },
  brandTitle: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 30,
    color: T.slate,
    letterSpacing: -0.5,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 24,
    paddingTop: 28,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popLg,
  },
  cardTopAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: T.violet,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  cardHeader: {
    marginBottom: 20,
  },
  cardTitle: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 26,
    color: T.slate,
    marginTop: 10,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    color: T.slateSubtle,
    lineHeight: 19,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.coralSoft,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    ...TravelTheme.shadows.popSm,
  },
  errorBannerText: {
    color: T.slate,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    flex: 1,
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 11.5,
    color: T.slate,
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  hintPill: {
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  passwordHint: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 10,
    color: T.slate,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 52,
  },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  eyeIcon: {
    padding: 6,
  },
  loginBtn: {
    backgroundColor: T.violet,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 18,
    paddingHorizontal: 20,
    ...TravelTheme.shadows.popMd,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    marginRight: 10,
    letterSpacing: 0.3,
  },
  btnArrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    backgroundColor: T.slateLine,
  },
  dividerDot: {
    marginHorizontal: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: T.slateSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  dividerText: {
    fontSize: 10,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.8,
  },
  googleBtn: {
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 999,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    ...TravelTheme.shadows.button,
  },
  googleBtnText: {
    color: T.slate,
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    gap: 6,
  },
  linkText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
  },
  registerPill: {
    backgroundColor: T.pinkSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  linkAction: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
});
