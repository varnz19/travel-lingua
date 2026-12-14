import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plane,
  Search,
  User,
  X,
} from 'lucide-react-native';
import React, { useContext, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { GeometricCanvas } from '../components/GeometricShapes';
import { TravelTheme } from '../constants/TravelTheme';
import { ProfileContext } from '../context/ProfileContext';
import { HapticsManager } from '../utils/HapticsManager';

const T = TravelTheme.colors;

const COUNTRY_CODES = [
  { name: 'India', code: '+91', flag: '🇮🇳', digits: [10] },
  { name: 'USA / Canada', code: '+1', flag: '🇺🇸', digits: [10] },
  { name: 'United Kingdom', code: '+44', flag: '🇬🇧', digits: [10, 11] },
  { name: 'Japan', code: '+81', flag: '🇯🇵', digits: [10, 11] },
  { name: 'France', code: '+33', flag: '🇫🇷', digits: [9, 10] },
  { name: 'Germany', code: '+49', flag: '🇩🇪', digits: [10, 11] },
  { name: 'Italy', code: '+39', flag: '🇮🇹', digits: [9, 10] },
  { name: 'Australia', code: '+61', flag: '🇦🇺', digits: [9] },
  { name: 'Spain', code: '+34', flag: '🇪🇸', digits: [9] },
  { name: 'Brazil', code: '+55', flag: '🇧🇷', digits: [10, 11] },
  { name: 'China', code: '+86', flag: '🇨🇳', digits: [11] },
  { name: 'South Korea', code: '+82', flag: '🇰🇷', digits: [9, 10] },
  { name: 'Mexico', code: '+52', flag: '🇲🇽', digits: [10] },
  { name: 'UAE', code: '+971', flag: '🇦🇪', digits: [9] },
  { name: 'Singapore', code: '+65', flag: '🇸🇬', digits: [8] },
];

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export default function SignupScreen() {
  const router = useRouter();
  const { signup } = useContext(ProfileContext);

  const [step, setStep] = useState<1 | 1.5 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [contactType, setContactType] = useState<'email' | 'phone'>('email');
  const [emailInput, setEmailInput] = useState('');

  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [phoneInput, setPhoneInput] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState(['', '', '', '', '', '']);

  const otpRef0 = React.useRef<TextInput>(null);
  const otpRef1 = React.useRef<TextInput>(null);
  const otpRef2 = React.useRef<TextInput>(null);
  const otpRef3 = React.useRef<TextInput>(null);
  const otpRef4 = React.useRef<TextInput>(null);
  const otpRef5 = React.useRef<TextInput>(null);
  const otpRefs = [otpRef0, otpRef1, otpRef2, otpRef3, otpRef4, otpRef5];

  const [nameInput, setNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [selectedLang, setSelectedLang] = useState('Japanese');
  const [destination, setDestination] = useState('Tokyo, Japan');
  const [departureDate, setDepartureDate] = useState('2026-08-25');
  const [duration] = useState('14 days');
  const [purpose] = useState('Backpacking');

  const languages = [
    { name: 'Japanese', flag: '🇯🇵' },
    { name: 'Spanish', flag: '🇪🇸' },
    { name: 'French', flag: '🇫🇷' },
    { name: 'German', flag: '🇩🇪' },
    { name: 'Italian', flag: '🇮🇹' },
  ];

  const filteredCountries = COUNTRY_CODES.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.code.includes(countrySearch)
  );

  const handleSendOtp = () => {
    HapticsManager.medium();
    if (contactType === 'email') {
      if (!emailInput.trim() || !emailInput.includes('@')) {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
        return;
      }
    } else {
      if (!phoneInput.trim()) {
        Alert.alert('Required', 'Please enter your phone number.');
        return;
      }
    }

    const otp = generateOtp();
    setGeneratedOtp(otp);
    setOtpInput(['', '', '', '', '', '']);

    if (Platform.OS === 'web') {
      alert(
        `📱 OTP Sent\n\nYour verification code is: ${otp}\n\n(In production, this would arrive via SMS/Email)`
      );
      setStep(1.5);
    } else {
      Alert.alert(
        '📱 OTP Sent',
        `Your verification code is: ${otp}\n\n(In production, this would arrive via SMS/Email)`,
        [{ text: 'Got it', onPress: () => setStep(1.5) }]
      );
    }
  };

  const handleVerifyOtp = () => {
    const enteredOtp = otpInput.join('');
    if (enteredOtp.length < 6) {
      Alert.alert('Incomplete', 'Please enter all 6 digits of your OTP.');
      return;
    }
    if (enteredOtp !== generatedOtp) {
      Alert.alert('Invalid OTP', 'The code you entered is incorrect. Please try again.');
      return;
    }
    HapticsManager.success();
    setStep(2);
  };

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otpInput];
    newOtp[index] = value;
    setOtpInput(newOtp);
    if (value && index < 5) {
      otpRefs[index + 1].current?.focus();
    }
    if (!value && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const evaluatePassword = (pwd: string) => {
    const p = pwd || '';
    const hasMinLength = p.length >= 8;
    const hasLower = /[a-z]/.test(p);
    const hasUpper = /[A-Z]/.test(p);
    const hasNumber = /[0-9]/.test(p);
    const hasSpecial = /[^A-Za-z0-9]/.test(p);

    let score = 0;
    if (hasMinLength) score += 1;
    if (hasLower && hasUpper) score += 1;
    if (hasNumber) score += 1;
    if (hasSpecial) score += 1;
    if (p.length >= 12) score += 1;

    let label = 'Too Short';
    let color = T.coral;

    if (!hasMinLength) {
      label = `${p.length}/8 chars`;
      color = T.coral;
    } else if (score <= 2) {
      label = 'Weak';
      color = T.yellowDark;
    } else if (score === 3) {
      label = 'Good';
      color = T.yellow;
    } else if (score >= 4) {
      label = 'Strong';
      color = T.mintDark;
    }

    return {
      score,
      label,
      color,
      hasMinLength,
      hasLower,
      hasUpper,
      hasNumber,
      hasSpecial,
    };
  };

  const passwordStrength = evaluatePassword(passwordInput);

  const handleStep2Next = () => {
    if (!nameInput.trim() || !usernameInput.trim() || !passwordInput.trim()) {
      Alert.alert('Required', 'Please fill in Name, Username, and Password to proceed.');
      return;
    }
    if (passwordInput.trim().length < 8) {
      Alert.alert('Password Too Short', 'Password must be at least 8 characters long.');
      return;
    }
    if (passwordStrength.score < 2) {
      Alert.alert(
        'Weak Password',
        'Please create a stronger password by including numbers or uppercase letters.'
      );
      return;
    }
    HapticsManager.medium();
    setStep(3);
  };

  const handleSignup = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    HapticsManager.medium();

    const signupData = {
      phoneNumber: contactType === 'phone' ? `${selectedCountry.code} ${phoneInput.trim()}` : '',
      email: contactType === 'email' ? emailInput.trim() : '',
      name: nameInput.trim(),
      username: usernameInput.trim(),
      password: passwordInput.trim(),
      learningLanguage: selectedLang,
    };

    const tripData = {
      destination: destination || 'Tokyo, Japan',
      departureDate: departureDate || '2026-08-25',
      duration: duration || '14 days',
      purpose: purpose || 'Backpacking',
    };

    const result = await signup(signupData, tripData);
    setIsSubmitting(false);

    if (result && result.success) {
      HapticsManager.success();
      router.replace('/(tabs)');
    } else {
      const errorMsg = result?.error || 'Registration failed. Please try again.';
      if (Platform.OS === 'web') {
        alert(`Error: ${errorMsg}`);
      } else {
        Alert.alert('Registration Error', errorMsg);
      }
    }
  };

  const currentStepIdx = step <= 1.5 ? 1 : step;

  return (
    <SafeAreaView style={styles.container}>
      <GeometricCanvas>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {/* Native App Top Navigation Bar */}
          <View style={styles.topNav}>
            <TouchableOpacity
              style={styles.navBackBtn}
              onPress={() => {
                if (step === 3) setStep(2);
                else if (step === 2) setStep(1);
                else if (step === 1.5) setStep(1);
                else router.back();
              }}
            >
              <ArrowLeft size={18} color={T.slate} strokeWidth={2.4} />
            </TouchableOpacity>

            {/* Clean Segmented Progress Bar */}
            <View style={styles.progressTrack}>
              {[1, 2, 3].map((s) => (
                <View
                  key={s}
                  style={[
                    styles.progressBarSegment,
                    currentStepIdx >= s && styles.progressBarSegmentActive,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.stepCounterText}>{currentStepIdx}/3</Text>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* ── STEP 1: Contact Input ── */}
            {step === 1 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Create Your Account</Text>
                <Text style={styles.cardSubtitle}>Choose how you would like to verify</Text>

                <View style={styles.toggleBar}>
                  <TouchableOpacity
                    style={[styles.toggleTab, contactType === 'email' && styles.toggleTabActive]}
                    onPress={() => {
                      HapticsManager.light();
                      setContactType('email');
                    }}
                  >
                    <Mail size={15} color={T.slate} strokeWidth={2.3} style={{ marginRight: 6 }} />
                    <Text
                      style={[
                        styles.toggleText,
                        contactType === 'email' && styles.toggleTextActive,
                      ]}
                    >
                      Email
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleTab, contactType === 'phone' && styles.toggleTabActive]}
                    onPress={() => {
                      HapticsManager.light();
                      setContactType('phone');
                    }}
                  >
                    <Phone size={15} color={T.slate} strokeWidth={2.3} style={{ marginRight: 6 }} />
                    <Text
                      style={[
                        styles.toggleText,
                        contactType === 'phone' && styles.toggleTextActive,
                      ]}
                    >
                      Phone
                    </Text>
                  </TouchableOpacity>
                </View>

                {contactType === 'email' ? (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>EMAIL ADDRESS</Text>
                    <View style={styles.inputWrapper}>
                      <View style={[styles.iconChip, { backgroundColor: T.violetSoft }]}>
                        <Mail size={15} color={T.slate} strokeWidth={2.3} />
                      </View>
                      <TextInput
                        style={styles.input}
                        placeholder="traveler@example.com"
                        value={emailInput}
                        onChangeText={setEmailInput}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        placeholderTextColor={T.slateMuted}
                      />
                    </View>
                  </View>
                ) : (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>MOBILE NUMBER</Text>
                    <View style={styles.phoneRow}>
                      <TouchableOpacity
                        style={styles.codePickerBtn}
                        onPress={() => setShowCountryPicker(true)}
                      >
                        <Text style={styles.codeFlag}>{selectedCountry.flag}</Text>
                        <Text style={styles.codeText}>{selectedCountry.code}</Text>
                      </TouchableOpacity>
                      <View style={styles.phoneInputWrapper}>
                        <TextInput
                          style={styles.input}
                          placeholder="Phone number"
                          value={phoneInput}
                          onChangeText={setPhoneInput}
                          keyboardType="phone-pad"
                          placeholderTextColor={T.slateMuted}
                        />
                      </View>
                    </View>
                  </View>
                )}

                <AnimatedPressable style={styles.primaryBtn} onPress={handleSendOtp}>
                  <Text style={styles.primaryBtnText}>Send Code</Text>
                  <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.6} />
                </AnimatedPressable>
              </View>
            )}

            {/* ── STEP 1.5: OTP Verify ── */}
            {step === 1.5 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Enter 6-Digit Code</Text>
                <Text style={styles.cardSubtitle}>
                  Sent to{' '}
                  {contactType === 'email'
                    ? emailInput
                    : `${selectedCountry.code} ${phoneInput}`}
                </Text>

                <View style={styles.otpContainer}>
                  {otpInput.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      ref={otpRefs[idx]}
                      style={[styles.otpBox, !!digit && styles.otpBoxFilled]}
                      value={digit}
                      onChangeText={(val) => handleOtpChange(val, idx)}
                      keyboardType="number-pad"
                      maxLength={1}
                      selectTextOnFocus
                    />
                  ))}
                </View>

                <AnimatedPressable style={styles.primaryBtn} onPress={handleVerifyOtp}>
                  <Text style={styles.primaryBtnText}>Verify & Continue</Text>
                  <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.6} />
                </AnimatedPressable>
              </View>
            )}

            {/* ── STEP 2: Credentials ── */}
            {step === 2 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Your Profile</Text>
                <Text style={styles.cardSubtitle}>Set up your traveler login details</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>FULL NAME</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.pinkSoft }]}>
                      <User size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Your name"
                      value={nameInput}
                      onChangeText={setNameInput}
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>USERNAME</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.yellowSoft }]}>
                      <User size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="username"
                      value={usernameInput}
                      onChangeText={setUsernameInput}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.label}>PASSWORD</Text>
                    {passwordInput.length > 0 && (
                      <Text
                        style={{
                          fontSize: 11,
                          fontFamily: 'Outfit_700Bold',
                          color: passwordStrength.color,
                        }}
                      >
                        {passwordStrength.label}
                      </Text>
                    )}
                  </View>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.mintSoft }]}>
                      <Lock size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Min 8 characters"
                      value={passwordInput}
                      onChangeText={setPasswordInput}
                      secureTextEntry={!showPassword}
                      placeholderTextColor={T.slateMuted}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      {showPassword ? (
                        <EyeOff size={18} color={T.slateMuted} />
                      ) : (
                        <Eye size={18} color={T.slateMuted} />
                      )}
                    </TouchableOpacity>
                  </View>

                  {passwordInput.length > 0 && (
                    <View style={{ marginTop: 8 }}>
                      <View style={styles.strengthMeterTrack}>
                        <View
                          style={{
                            height: '100%',
                            width: `${Math.min(100, Math.max(15, passwordStrength.score * 20))}%`,
                            backgroundColor: passwordStrength.color,
                          }}
                        />
                      </View>
                    </View>
                  )}
                </View>

                <AnimatedPressable style={styles.primaryBtn} onPress={handleStep2Next}>
                  <Text style={styles.primaryBtnText}>Next: Trip Setup</Text>
                  <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.6} />
                </AnimatedPressable>
              </View>
            )}

            {/* ── STEP 3: Destination & Trip Setup ── */}
            {step === 3 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Trip Setup</Text>
                <Text style={styles.cardSubtitle}>Personalize your destination phrasebook</Text>

                <Text style={styles.label}>TARGET LANGUAGE</Text>
                <View style={styles.languageContainer}>
                  {languages.map((lang) => {
                    const active = selectedLang === lang.name;
                    return (
                      <TouchableOpacity
                        key={lang.name}
                        style={[styles.languageCard, active && styles.languageCardActive]}
                        onPress={() => {
                          HapticsManager.light();
                          setSelectedLang(lang.name);
                        }}
                      >
                        <Text style={styles.languageFlag}>{lang.flag}</Text>
                        <Text
                          style={[
                            styles.languageLabel,
                            active && styles.languageLabelActive,
                          ]}
                        >
                          {lang.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>DESTINATION</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.pinkSoft }]}>
                      <MapPin size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Tokyo, Japan"
                      value={destination}
                      onChangeText={setDestination}
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>DEPARTURE DATE</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.mintSoft }]}>
                      <Calendar size={15} color={T.slate} strokeWidth={2.3} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="2026-08-25"
                      value={departureDate}
                      onChangeText={setDepartureDate}
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <AnimatedPressable
                  style={[styles.primaryBtn, isSubmitting && { opacity: 0.75 }]}
                  onPress={handleSignup}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>Start Using App</Text>
                      <Plane size={16} color="#FFFFFF" strokeWidth={2.5} />
                    </>
                  )}
                </AnimatedPressable>
              </View>
            )}

            <View style={styles.linkContainer}>
              <Text style={styles.linkText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/login')}>
                <Text style={styles.linkAction}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Country Code Bottom Sheet Modal */}
        <Modal
          visible={showCountryPicker}
          animationType="slide"
          transparent
          statusBarTranslucent
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowCountryPicker(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Country Code</Text>
              <TouchableOpacity
                onPress={() => setShowCountryPicker(false)}
                style={styles.modalCloseBtn}
              >
                <X size={17} color={T.slate} strokeWidth={2.4} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchWrapper}>
              <Search size={17} color={T.slateMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search country..."
                value={countrySearch}
                onChangeText={setCountrySearch}
                placeholderTextColor={T.slateMuted}
              />
            </View>

            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code + item.name}
              renderItem={({ item }) => {
                const isActive =
                  selectedCountry.code === item.code && item.name === selectedCountry.name;
                return (
                  <TouchableOpacity
                    style={[styles.countryRow, isActive && styles.countryRowActive]}
                    onPress={() => {
                      setSelectedCountry(item);
                      setPhoneInput('');
                      setShowCountryPicker(false);
                    }}
                  >
                    <Text style={styles.countryFlag}>{item.flag}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.countryName}>{item.name}</Text>
                      <Text style={styles.countryDigits}>
                        {item.digits.join(' or ')} digits
                      </Text>
                    </View>
                    <Text style={styles.countryCode}>{item.code}</Text>
                  </TouchableOpacity>
                );
              }}
              contentContainerStyle={{ paddingBottom: 40 }}
            />
          </View>
        </Modal>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.cream },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 12,
  },
  navBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  progressBarSegment: {
    flex: 1,
    height: 7,
    borderRadius: 999,
    backgroundColor: T.creamBorder,
  },
  progressBarSegmentActive: {
    backgroundColor: T.violet,
  },
  stepCounterText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 12.5,
    color: T.slateMuted,
  },
  scrollContent: { padding: 18, paddingBottom: 40 },
  card: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  cardTitle: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginBottom: 18,
  },
  toggleBar: {
    flexDirection: 'row',
    backgroundColor: T.cream,
    borderRadius: 999,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  toggleTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 999,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  toggleTabActive: {
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  toggleText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  toggleTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_700Bold',
  },
  inputGroup: { marginBottom: 14 },
  label: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    letterSpacing: 0.7,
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
  phoneRow: { flexDirection: 'row', gap: 10 },
  codePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 50,
    backgroundColor: T.cream,
    gap: 6,
  },
  codeFlag: { fontSize: 18 },
  codeText: { fontSize: 13.5, fontFamily: 'Outfit_700Bold', color: T.slate },
  phoneInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 50,
    backgroundColor: T.cream,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
    marginTop: 6,
  },
  otpBox: {
    width: 46,
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    textAlign: 'center',
    fontSize: 21,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    backgroundColor: T.cream,
  },
  otpBoxFilled: {
    backgroundColor: T.violetSoft,
    borderColor: T.violetDark,
  },
  strengthMeterTrack: {
    height: 6,
    backgroundColor: T.creamBorder,
    borderRadius: 999,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    backgroundColor: T.violet,
    height: 50,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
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
  languageContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 999,
    width: '48%',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  languageCardActive: {
    backgroundColor: T.violetSoft,
  },
  languageFlag: { fontSize: 18, marginRight: 8 },
  languageLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  languageLabelActive: {
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 41, 59, 0.4)' },
  modalSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '62%',
    backgroundColor: T.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: T.slate,
    overflow: 'hidden',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: T.slateLine,
    alignSelf: 'center',
    marginTop: 10,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.cream,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: T.slateLine,
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 999,
    paddingHorizontal: 14,
    backgroundColor: T.cream,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: T.cream,
    gap: 12,
  },
  countryRowActive: { backgroundColor: T.violetSoft },
  countryFlag: { fontSize: 21 },
  countryName: { fontSize: 14, fontFamily: 'Outfit_600SemiBold', color: T.slate },
  countryDigits: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  countryCode: { fontSize: 13, fontFamily: 'Outfit_700Bold', color: T.violetDark },
});
