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
import { GeometricCanvas } from '../components/GeometricShapes';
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
              {/* ── Mobile App Brand Header ────────────────── */}
              <View style={styles.brandContainer}>
                <View style={styles.logoTile}>
                  <Plane size={26} color={T.slate} strokeWidth={2.4} />
                </View>
                <Text style={styles.brandTitle}>Travel·Lingua</Text>
                <Text style={styles.brandSub}>Smart travel translation & survival phrases</Text>
              </View>

              {/* ── Clean White Geometric Login Card ───────── */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Sign In</Text>
                <Text style={styles.cardSubtitle}>
                  Access your offline packs, translator & trip kit
                </Text>

                {!!errorMessage && (
                  <View style={styles.errorBanner}>
                    <AlertCircle size={17} color={T.danger} strokeWidth={2.3} style={{ marginRight: 8 }} />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>EMAIL OR USERNAME</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.violetSoft }]}>
                      <User size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Email or username"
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
                    <Text style={styles.passwordHint}>Min 8 chars</Text>
                  </View>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.mintSoft }]}>
                      <Lock size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="••••••••"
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
                        <EyeOff size={18} color={T.slateMuted} strokeWidth={2.1} />
                      ) : (
                        <Eye size={18} color={T.slateMuted} strokeWidth={2.1} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <AnimatedPressable style={styles.loginBtn} onPress={handleLogin}>
                  <Text style={styles.loginBtnText}>Continue</Text>
                  <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.6} />
                </AnimatedPressable>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.dividerLine} />
                </View>

                <AnimatedPressable style={styles.googleBtn} onPress={handleGoogleLogin}>
                  <View style={styles.googleDot}>
                    <Globe size={15} color={T.slate} strokeWidth={2.3} />
                  </View>
                  <Text style={styles.googleBtnText}>Continue with Google</Text>
                </AnimatedPressable>
              </View>

              <View style={styles.linkContainer}>
                <Text style={styles.linkText}>New traveler? </Text>
                <TouchableOpacity onPress={() => router.push('/signup')}>
                  <Text style={styles.linkAction}>Create Account</Text>
                </TouchableOpacity>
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
    paddingVertical: 24,
  },
  innerContainer: {
    width: '100%',
    paddingHorizontal: 20,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 22,
  },
  logoTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    marginBottom: 10,
    ...TravelTheme.shadows.popSm,
  },
  brandTitle: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 26,
    color: T.slate,
    letterSpacing: -0.4,
  },
  brandSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    color: T.slateMuted,
    marginTop: 3,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: T.slate,
    padding: 20,
    ...TravelTheme.shadows.popMd,
  },
  cardTitle: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 22,
    color: T.slate,
    marginBottom: 3,
  },
  cardSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    color: T.slateMuted,
    marginBottom: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.coralSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 14,
    padding: 11,
    marginBottom: 14,
  },
  errorBannerText: {
    color: T.slate,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    flex: 1,
  },
  inputGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 11,
    color: T.slate,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  passwordHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    color: T.slateMuted,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 50,
  },
  iconChip: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 46,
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
    borderWidth: 1.5,
    borderColor: T.slate,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: T.slateLine,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  googleBtn: {
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 999,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...TravelTheme.shadows.popSm,
  },
  googleDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: T.yellowSoft,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    color: T.slate,
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  linkText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
  },
  linkAction: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
  },
});
