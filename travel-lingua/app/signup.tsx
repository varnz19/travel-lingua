import { useRouter } from 'expo-router';
import {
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
  Sparkles,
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
import { GeometricCanvas, StickerBadge, GeoDecorator } from '../components/GeometricShapes';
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
    { name: 'Japanese', flag: '🇯🇵', bg: T.yellowSoft },
    { name: 'Hindi', flag: '🇮🇳', bg: T.mintSoft },
    { name: 'Spanish', flag: '🇪🇸', bg: T.pinkSoft },
    { name: 'French', flag: '🇫🇷', bg: T.violetSoft },
    { name: 'German', flag: '🇩🇪', bg: T.skySoft },
    { name: 'Italian', flag: '🇮🇹', bg: T.yellowSoft },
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
      label = `${p.length}/8 characters`;
      color = T.coral;
    } else if (score <= 2) {
      label = 'Weak';
      color = T.yellowDark;
    } else if (score === 3) {
      label = 'Good';
      color = T.yellow;
    } else if (score === 4) {
      label = 'Strong';
      color = T.mint;
    } else {
      label = 'Very Strong';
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
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.brandContainer}>
              <GeoDecorator variant="auth" />
              <View style={styles.logoTile}>
                <Plane size={26} color={T.slate} strokeWidth={2.5} />
              </View>
              <Text style={styles.brandTitle}>Travel·Lingua</Text>
              <View style={{ marginTop: 6 }}>
                <StickerBadge
                  label="NEW PASSENGER REGISTRATION"
                  bg={T.yellow}
                  tilt={1.5}
                  icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
                />
              </View>

              <View style={styles.stepDotsRow}>
                {[
                  { id: 1, color: T.violet, label: '1. Verify' },
                  { id: 2, color: T.pink, label: '2. Profile' },
                  { id: 3, color: T.mint, label: '3. Trip' },
                ].map((s) => {
                  const active = currentStepIdx === s.id;
                  const done = currentStepIdx > s.id;
                  return (
                    <View
                      key={s.id}
                      style={[
                        styles.stepPill,
                        (active || done) && {
                          backgroundColor: s.color,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepPillText,
                          active && s.id === 1 && { color: '#FFFFFF' },
                        ]}
                      >
                        {s.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {step === 1 && (
              <View style={styles.card}>
                <View style={[styles.cardTopAccent, { backgroundColor: T.violet }]} />

                <StickerBadge label="STEP 1 OF 3 • CONTACT" bg={T.violetSoft} tilt={-1.5} />
                <Text style={styles.cardTitle}>Begin Flight Prep</Text>
                <Text style={styles.cardSubtitle}>Choose your verification channel</Text>

                <View style={styles.toggleBar}>
                  <TouchableOpacity
                    style={[styles.toggleTab, contactType === 'email' && styles.toggleTabActive]}
                    onPress={() => {
                      HapticsManager.light();
                      setContactType('email');
                    }}
                  >
                    <Mail
                      size={16}
                      color={T.slate}
                      strokeWidth={2.4}
                      style={{ marginRight: 6 }}
                    />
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
                    <Phone
                      size={16}
                      color={T.slate}
                      strokeWidth={2.4}
                      style={{ marginRight: 6 }}
                    />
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
                        <Mail size={16} color={T.slate} strokeWidth={2.4} />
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
                  <Text style={styles.primaryBtnText}>Send Verification Code</Text>
                  <View style={styles.btnArrowCircle}>
                    <ArrowRight size={15} color={T.slate} strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>

                <View style={styles.linkContainer}>
                  <Text style={styles.linkText}>Already registered? </Text>
                  <TouchableOpacity
                    style={styles.signInPill}
                    onPress={() => router.push('/login')}
                  >
                    <Text style={styles.linkAction}>Sign In →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {step === 1.5 && (
              <View style={styles.card}>
                <View style={[styles.cardTopAccent, { backgroundColor: T.yellow }]} />

                <StickerBadge label="SECURITY CHECK" bg={T.yellow} tilt={-2} />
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
                  <View style={styles.btnArrowCircle}>
                    <ArrowRight size={15} color={T.slate} strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>

                <TouchableOpacity style={styles.backStepBtn} onPress={() => setStep(1)}>
                  <Text style={styles.backStepText}>Change Contact Info</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 2 && (
              <View style={styles.card}>
                <View style={[styles.cardTopAccent, { backgroundColor: T.pink }]} />

                <StickerBadge label="STEP 2 OF 3 • PASSENGER INFO" bg={T.pink} tilt={1.5} />
                <Text style={styles.cardTitle}>Create Profile</Text>
                <Text style={styles.cardSubtitle}>Set your traveler credentials</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>FULL NAME</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.pinkSoft }]}>
                      <User size={16} color={T.slate} strokeWidth={2.4} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Demo Traveler"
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
                      <User size={16} color={T.slate} strokeWidth={2.4} />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="demotraveler"
                      value={usernameInput}
                      onChangeText={setUsernameInput}
                      autoCapitalize="none"
                      placeholderTextColor={T.slateMuted}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={styles.label}>PASSWORD</Text>
                    {passwordInput.length > 0 && (
                      <View
                        style={[
                          styles.strengthPill,
                          { backgroundColor: passwordStrength.color },
                        ]}
                      >
                        <Text style={styles.strengthPillText}>{passwordStrength.label}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.mintSoft }]}>
                      <Lock size={16} color={T.slate} strokeWidth={2.4} />
                    </View>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Min 8 chars (e.g. Pass1234!)"
                      value={passwordInput}
                      onChangeText={setPasswordInput}
                      secureTextEntry={!showPassword}
                      placeholderTextColor={T.slateMuted}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      {showPassword ? (
                        <EyeOff size={18} color={T.slate} />
                      ) : (
                        <Eye size={18} color={T.slate} />
                      )}
                    </TouchableOpacity>
                  </View>

                  {passwordInput.length > 0 && (
                    <View style={{ marginTop: 10 }}>
                      <View style={styles.strengthMeterTrack}>
                        <View
                          style={{
                            height: '100%',
                            width: `${Math.min(100, Math.max(15, passwordStrength.score * 20))}%`,
                            backgroundColor: passwordStrength.color,
                          }}
                        />
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <Text
                          style={[
                            styles.reqCheckText,
                            passwordStrength.hasMinLength && styles.reqCheckDone,
                          ]}
                        >
                          {passwordStrength.hasMinLength ? '✓ 8+ chars' : '✗ 8+ chars'}
                        </Text>
                        <Text
                          style={[
                            styles.reqCheckText,
                            passwordStrength.hasUpper && styles.reqCheckDone,
                          ]}
                        >
                          {passwordStrength.hasUpper ? '✓ Uppercase' : '○ Uppercase'}
                        </Text>
                        <Text
                          style={[
                            styles.reqCheckText,
                            passwordStrength.hasNumber && styles.reqCheckDone,
                          ]}
                        >
                          {passwordStrength.hasNumber ? '✓ Number' : '○ Number'}
                        </Text>
                        <Text
                          style={[
                            styles.reqCheckText,
                            passwordStrength.hasSpecial && styles.reqCheckDone,
                          ]}
                        >
                          {passwordStrength.hasSpecial ? '✓ Symbol' : '○ Symbol'}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                <AnimatedPressable style={styles.primaryBtn} onPress={handleStep2Next}>
                  <Text style={styles.primaryBtnText}>Continue to Trip Setup</Text>
                  <View style={styles.btnArrowCircle}>
                    <ArrowRight size={15} color={T.slate} strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>
              </View>
            )}

            {step === 3 && (
              <View style={styles.card}>
                <View style={[styles.cardTopAccent, { backgroundColor: T.mint }]} />

                <StickerBadge label="STEP 3 OF 3 • FLIGHT DETAILS" bg={T.mint} tilt={-1.5} />
                <Text style={styles.cardTitle}>Upcoming Trip</Text>
                <Text style={styles.cardSubtitle}>Target language & travel destination</Text>

                <Text style={styles.label}>PRIMARY DESTINATION LANGUAGE</Text>
                <View style={styles.languageContainer}>
                  {languages.map((lang) => {
                    const active = selectedLang === lang.name;
                    return (
                      <TouchableOpacity
                        key={lang.name}
                        style={[
                          styles.languageCard,
                          { backgroundColor: active ? T.yellow : lang.bg },
                          active && styles.languageCardActive,
                        ]}
                        onPress={() => {
                          HapticsManager.light();
                          setSelectedLang(lang.name);
                          if (lang.name === 'Hindi' && destination === 'Tokyo, Japan') {
                            setDestination('New Delhi, India');
                          } else if (
                            lang.name === 'Japanese' &&
                            destination === 'New Delhi, India'
                          ) {
                            setDestination('Tokyo, Japan');
                          }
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
                  <Text style={styles.label}>DESTINATION CITY / COUNTRY</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.pinkSoft }]}>
                      <MapPin size={16} color={T.slate} strokeWidth={2.4} />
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
                  <Text style={styles.label}>DEPARTURE DATE (YYYY-MM-DD)</Text>
                  <View style={styles.inputWrapper}>
                    <View style={[styles.iconChip, { backgroundColor: T.mintSoft }]}>
                      <Calendar size={16} color={T.slate} strokeWidth={2.4} />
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
                      <Text style={styles.primaryBtnText}>Issue Boarding Pass & Enter</Text>
                      <View style={styles.btnArrowCircle}>
                        <Plane size={15} color={T.slate} strokeWidth={2.6} />
                      </View>
                    </>
                  )}
                </AnimatedPressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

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
              <Text style={styles.modalTitle}>Select Country Code</Text>
              <TouchableOpacity
                onPress={() => setShowCountryPicker(false)}
                style={styles.modalCloseBtn}
              >
                <X size={18} color={T.slate} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchWrapper}>
              <Search size={18} color={T.slate} style={{ marginRight: 8 }} />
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
                    <View style={styles.countryCodePill}>
                      <Text style={styles.countryCode}>{item.code}</Text>
                    </View>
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
  container: { flex: 1, backgroundColor: T.white },
  scrollContent: { padding: 20, paddingBottom: 48, maxWidth: 460, width: '100%', alignSelf: 'center' },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 22,
    marginTop: 8,
    position: 'relative',
  },
  logoTile: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...TravelTheme.shadows.popSm,
  },
  brandTitle: {
    fontSize: 27,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.5,
  },
  stepDotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  stepPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    backgroundColor: T.white,
    ...TravelTheme.shadows.popXs,
  },
  stepPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 26,
    padding: 24,
    borderWidth: 2,
    borderColor: T.slate,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popLg,
  },
  cardTopAccent: {
    height: 0,
  },
  cardTitle: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 6,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginBottom: 18,
    lineHeight: 19,
  },
  toggleBar: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 13,
    padding: 4,
    marginBottom: 20,
  },
  toggleTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  toggleTabActive: {
    backgroundColor: T.white,
    ...TravelTheme.shadows.popSm,
  },
  toggleText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  toggleTextActive: {
    color: T.slate,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 10,
    height: 48,
  },
  iconChip: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 46,
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slate,
  },
  phoneRow: { flexDirection: 'row', gap: 10 },
  codePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: T.slateLine,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: T.slateSoft,
    gap: 6,
  },
  codeFlag: { fontSize: 18 },
  codeText: { fontSize: 13.5, fontFamily: 'PlusJakartaSans_700Bold', color: T.slate },
  phoneInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: T.slateLine,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: T.slateSoft,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
    marginTop: 8,
  },
  otpBox: {
    width: 46,
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: T.slateLine,
    textAlign: 'center',
    fontSize: 21,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    backgroundColor: T.slateSoft,
  },
  otpBoxFilled: {
    backgroundColor: T.violetSoft,
    borderColor: T.violet,
  },
  strengthPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
  },
  strengthPillText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  strengthMeterTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 8,
  },
  reqCheckText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
  reqCheckDone: {
    color: T.mintDark,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  primaryBtn: {
    flexDirection: 'row',
    backgroundColor: T.violet,
    height: 50,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 2,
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
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  btnArrowCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStepBtn: {
    borderColor: T.slateLine,
    borderWidth: 1,
    backgroundColor: T.slateSoft,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  backStepText: {
    color: T.slateSubtle,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    gap: 6,
  },
  linkText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
  },
  signInPill: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  linkAction: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.violet,
  },
  languageContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slateLine,
    borderBottomWidth: 3,
    borderBottomColor: '#CBD5E1',
    borderRadius: 14,
    width: '48%',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  languageCardActive: {
    borderColor: T.violet,
    borderBottomColor: T.violetDark,
  },
  languageFlag: { fontSize: 18, marginRight: 8 },
  languageLabel: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  languageLabelActive: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
  modalSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '62%',
    backgroundColor: T.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginTop: 10,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.slateSoft,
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
    borderWidth: 1,
    borderColor: T.slateLine,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: T.slateSoft,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slate,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  countryRowActive: { backgroundColor: T.violetSoft },
  countryFlag: { fontSize: 21 },
  countryName: { fontSize: 14, fontFamily: 'PlusJakartaSans_700Bold', color: T.slate },
  countryDigits: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  countryCodePill: {
    backgroundColor: T.slateSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countryCode: { fontSize: 12.5, fontFamily: 'PlusJakartaSans_700Bold', color: T.slate },
});
