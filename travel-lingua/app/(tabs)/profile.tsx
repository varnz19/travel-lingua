import React, { useContext, useState } from 'react';
import {
  Alert,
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
import { useRouter } from 'expo-router';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Edit3,
  Flame,
  Globe,
  LogOut,
  Luggage,
  MapPin,
  User,
  X,
  Zap,
} from 'lucide-react-native';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import {
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';

const T = TravelTheme.colors;

const TRIP_STYLES = [
  'Tourism & Vacation',
  'Solo Backpacking',
  'Business Travel',
  'Family Vacation',
  'Romantic Getaway',
  'Cultural Immersion',
];

export default function ProfileScreen() {
  const router = useRouter();
  const {
    name,
    username,
    email,
    trip,
    xp = 0,
    streak = 0,
    lessonsCompleted = 0,
    learningLanguage,
    practicedPhrases = {},
    getDaysUntilDeparture,
    calculateScenarioReadiness,
    updateProfile,
    updateTrip,
    logout,
  } = useContext(ProfileContext);

  const [showRecapModal, setShowRecapModal] = useState(false);
  const [showReadinessModal, setShowReadinessModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [badgesExpanded, setBadgesExpanded] = useState(false);

  const [editName, setEditName] = useState(name || 'Traveler');
  const [editUsername, setEditUsername] = useState(username || 'traveler');
  const [editDestination, setEditDestination] = useState(
    trip?.destination || 'Tokyo, Japan'
  );
  const [editDepartureDate, setEditDepartureDate] = useState(
    trip?.departureDate || '2026-08-25'
  );
  const [editTripType, setEditTripType] = useState(
    trip?.purpose || 'Tourism & Vacation'
  );
  const [editLanguage, setEditLanguage] = useState(learningLanguage || 'Japanese');

  const daysRemaining = getDaysUntilDeparture();
  const isTripEnded = daysRemaining === 0;
  const totalPracticedCount = Object.keys(practicedPhrases).length;

  const scenarios = calculateScenarioReadiness();
  const readyCount = scenarios.filter((s: any) => s.ready).length;
  const totalScenarios = scenarios.length;
  const readinessPercentage = Math.round((readyCount / totalScenarios) * 100);

  const getReadinessStatus = (pct: number) => {
    if (pct >= 80) return { label: 'FLIGHT READY', bg: T.mint };
    if (pct >= 50) return { label: 'ON TRACK', bg: T.yellow };
    return { label: 'GETTING STARTED', bg: T.pink };
  };

  const readinessStatus = getReadinessStatus(readinessPercentage);

  const handleOpenEdit = () => {
    HapticsManager.light();
    setEditName(name || '');
    setEditUsername(username || '');
    setEditDestination(trip?.destination || 'Tokyo, Japan');
    setEditDepartureDate(trip?.departureDate || '2026-08-25');
    setEditTripType(trip?.purpose || 'Tourism & Vacation');
    setEditLanguage(learningLanguage || 'Japanese');
    setShowEditModal(true);
  };

  const handleSaveProfile = () => {
    if (!editName.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }

    HapticsManager.success();
    updateProfile({
      name: editName.trim(),
      username: editUsername.trim(),
      learningLanguage: editLanguage,
    });

    updateTrip({
      destination: editDestination.trim(),
      departureDate: editDepartureDate.trim(),
      purpose: editTripType.trim(),
    });

    setShowEditModal(false);
    if (Platform.OS !== 'web') {
      Alert.alert('Saved', 'Your profile and trip details have been updated.');
    }
  };

  const handleLogout = () => {
    HapticsManager.medium();
    logout();
    router.replace('/login');
  };

  const milestonesList = [
    {
      id: 'b1',
      title: 'First Phrase',
      desc: 'Completed initial practice',
      icon: '👣',
      unlocked: totalPracticedCount > 0,
    },
    {
      id: 'b2',
      title: 'Itinerary Set',
      desc: 'Configured trip details',
      icon: learningLanguage === 'Hindi' ? '🇮🇳' : '🇯🇵',
      unlocked: !!trip?.destination,
    },
    {
      id: 'b3',
      title: 'Table Ready',
      desc: 'Practiced 3+ dining phrases',
      icon: '🍜',
      unlocked: totalPracticedCount >= 3,
    },
    {
      id: 'b4',
      title: 'Confident Flyer',
      desc: 'Practiced 5+ core expressions',
      icon: '✈️',
      unlocked: totalPracticedCount >= 5,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* ── Traveler Identity Card ── */}
          <View style={styles.identityCard}>
            <GeometricBadgeTile index={0} size={54}>
              <User size={25} color={T.slate} strokeWidth={2.5} />
            </GeometricBadgeTile>
            <View style={{ flex: 1, paddingHorizontal: 14 }}>
              <Text style={styles.userName}>{name || username || 'Traveler'}</Text>
              <Text style={styles.userEmail}>{email || 'Traveler account'}</Text>
            </View>
            <TouchableOpacity style={styles.editCircleBtn} onPress={handleOpenEdit}>
              <Edit3 size={15} color={T.slate} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          {/* ── 3-Stat Bento Strip ── */}
          <View style={styles.statsBentoRow}>
            <View style={[styles.statBentoTile, { backgroundColor: T.yellowSoft }]}>
              <Flame size={16} color={T.slate} strokeWidth={2.5} />
              <Text style={styles.statVal}>{streak}</Text>
              <Text style={styles.statLabel}>STREAK</Text>
            </View>

            <View style={[styles.statBentoTile, { backgroundColor: T.violetSoft }]}>
              <Zap size={16} color={T.slate} strokeWidth={2.5} />
              <Text style={styles.statVal}>{xp}</Text>
              <Text style={styles.statLabel}>TOTAL XP</Text>
            </View>

            <View style={[styles.statBentoTile, { backgroundColor: T.mintSoft }]}>
              <Award size={16} color={T.slate} strokeWidth={2.5} />
              <Text style={styles.statVal}>{lessonsCompleted}</Text>
              <Text style={styles.statLabel}>LESSONS</Text>
            </View>
          </View>

          {/* ── Travel Readiness Card ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Travel Readiness</Text>
            <StickerBadge
              label={readinessStatus.label}
              bg={readinessStatus.bg}
              tilt={1}
            />
          </View>

          <AnimatedPressable
            style={styles.readinessCard}
            onPress={() => {
              HapticsManager.light();
              setShowReadinessModal(true);
            }}
          >
            <View style={styles.readinessTop}>
              <View style={styles.pctStamp}>
                <Text style={styles.readinessBigPct}>{readinessPercentage}%</Text>
              </View>
              <View style={{ flex: 1, paddingHorizontal: 14 }}>
                <Text style={styles.readinessTitle}>
                  {readyCount} of {totalScenarios} situations ready
                </Text>
                <Text style={styles.readinessSub}>
                  Tap to inspect category mastery & offline audio
                </Text>
              </View>
              <View style={styles.goDotDark}>
                <ChevronRight size={15} color="#FFFFFF" strokeWidth={2.8} />
              </View>
            </View>

            <View style={styles.meterTrack}>
              <View
                style={[
                  styles.meterFill,
                  { width: `${Math.max(8, readinessPercentage)}%` },
                ]}
              />
            </View>
          </AnimatedPressable>

          {/* ── Active Trip Details ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Trip Itinerary</Text>
            <TouchableOpacity style={styles.editMiniPill} onPress={handleOpenEdit}>
              <Text style={styles.editMiniText}>Edit Trip</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoListCard}>
            {[
              {
                icon: <MapPin size={15} color={T.slate} strokeWidth={2.5} />,
                bg: T.pinkSoft,
                label: 'Destination',
                value: trip?.destination || 'Tokyo, Japan',
              },
              {
                icon: <Calendar size={15} color={T.slate} strokeWidth={2.5} />,
                bg: T.yellowSoft,
                label: 'Departure',
                value: trip?.departureDate || '2026-08-25',
              },
              {
                icon: <Luggage size={15} color={T.slate} strokeWidth={2.5} />,
                bg: T.mintSoft,
                label: 'Style',
                value: trip?.purpose || 'Tourism & Vacation',
              },
              {
                icon: <Globe size={15} color={T.slate} strokeWidth={2.5} />,
                bg: T.violetSoft,
                label: 'Language',
                value: learningLanguage || 'Japanese',
              },
            ].map((row, idx) => (
              <View
                key={row.label}
                style={[
                  styles.infoRow,
                  idx < 3 && { borderBottomWidth: 1.5, borderBottomColor: '#E2E8F0' },
                ]}
              >
                <View style={[styles.infoIconBox, { backgroundColor: row.bg }]}>
                  {row.icon}
                </View>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue} numberOfLines={1}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          {/* ── Trip Recap Link ── */}
          <AnimatedPressable
            style={styles.recapRowCard}
            onPress={() => {
              HapticsManager.light();
              setShowRecapModal(true);
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.recapTitle}>
                {isTripEnded ? 'Trip Summary Ready' : 'Preparation Summary'}
              </Text>
              <Text style={styles.recapSub}>
                Review phrases practiced for {trip?.destination || 'Japan'}
              </Text>
            </View>
            <View style={styles.goDotDark}>
              <ChevronRight size={15} color="#FFFFFF" strokeWidth={2.8} />
            </View>
          </AnimatedPressable>

          {/* ── Milestones ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Milestones</Text>
            <TouchableOpacity
              style={styles.editMiniPill}
              onPress={() => {
                HapticsManager.light();
                setBadgesExpanded(!badgesExpanded);
              }}
            >
              <Text style={styles.editMiniText}>
                {badgesExpanded ? 'Less' : 'View All'}
              </Text>
              {badgesExpanded ? (
                <ChevronUp size={13} color={T.slate} strokeWidth={2.6} />
              ) : (
                <ChevronDown size={13} color={T.slate} strokeWidth={2.6} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.milestonesGrid}>
            {(badgesExpanded ? milestonesList : milestonesList.slice(0, 2)).map(
              (b, idx) => (
                <View
                  key={b.id}
                  style={[
                    styles.milestoneCard,
                    !b.unlocked && { opacity: 0.55 },
                  ]}
                >
                  <GeometricBadgeTile index={idx} size={42}>
                    <Text style={{ fontSize: 19 }}>{b.icon}</Text>
                  </GeometricBadgeTile>
                  <Text style={styles.milestoneTitle}>{b.title}</Text>
                  <Text style={styles.milestoneDesc}>{b.desc}</Text>
                </View>
              )
            )}
          </View>

          <AnimatedPressable style={styles.logoutBtn} onPress={handleLogout}>
            <LogOut size={16} color={T.slate} strokeWidth={2.5} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </AnimatedPressable>
        </ScrollView>

        {/* ── Edit Profile Sheet ── */}
        <Modal
          visible={showEditModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowEditModal(false)}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Edit Profile & Trip</Text>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setShowEditModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 14 }}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>FULL NAME</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Your name"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>USERNAME</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={editUsername}
                    onChangeText={setEditUsername}
                    placeholder="username"
                    autoCapitalize="none"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>DESTINATION</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={editDestination}
                    onChangeText={setEditDestination}
                    placeholder="Tokyo, Japan"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>DEPARTURE DATE (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={editDepartureDate}
                    onChangeText={setEditDepartureDate}
                    placeholder="2026-08-25"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>TRIP STYLE</Text>
                  <View style={styles.chipsWrap}>
                    {TRIP_STYLES.map((styleOption) => {
                      const isSelected = editTripType === styleOption;
                      return (
                        <TouchableOpacity
                          key={styleOption}
                          style={[
                            styles.styleChip,
                            isSelected && styles.styleChipSelected,
                          ]}
                          onPress={() => {
                            HapticsManager.light();
                            setEditTripType(styleOption);
                          }}
                        >
                          <Text
                            style={[
                              styles.styleChipText,
                              isSelected && styles.styleChipTextSelected,
                            ]}
                          >
                            {styleOption}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>LEARNING LANGUAGE</Text>
                  <View style={[styles.chipsWrap, { marginBottom: 8 }]}>
                    {['Japanese', 'Hindi'].map((langOpt) => {
                      const isSelected = editLanguage === langOpt;
                      return (
                        <TouchableOpacity
                          key={langOpt}
                          style={[
                            styles.styleChip,
                            isSelected && styles.styleChipSelected,
                          ]}
                          onPress={() => {
                            HapticsManager.light();
                            setEditLanguage(langOpt);
                            if (
                              langOpt === 'Hindi' &&
                              editDestination.trim() === 'Tokyo, Japan'
                            ) {
                              setEditDestination('New Delhi, India');
                            } else if (
                              langOpt === 'Japanese' &&
                              editDestination.trim() === 'New Delhi, India'
                            ) {
                              setEditDestination('Tokyo, Japan');
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.styleChipText,
                              isSelected && styles.styleChipTextSelected,
                            ]}
                          >
                            {langOpt === 'Hindi' ? '🇮🇳 Hindi' : '🇯🇵 Japanese'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TextInput
                    style={styles.fieldInput}
                    value={editLanguage}
                    onChangeText={setEditLanguage}
                    placeholder="Japanese or Hindi"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>
              </ScrollView>

              <AnimatedPressable style={styles.savePrimaryBtn} onPress={handleSaveProfile}>
                <Check size={17} color="#FFFFFF" strokeWidth={2.7} />
                <Text style={styles.savePrimaryText}>Save Changes</Text>
              </AnimatedPressable>
            </View>
          </View>
        </Modal>

        {/* ── Readiness Breakdown Sheet ── */}
        <Modal
          visible={showReadinessModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowReadinessModal(false)}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Readiness Breakdown</Text>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setShowReadinessModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                {scenarios.map((sc: any, idx: number) => (
                  <View key={sc.key} style={styles.auditRow}>
                    <GeometricBadgeTile index={idx} size={40}>
                      <Text style={{ fontSize: 17 }}>{sc.icon}</Text>
                    </GeometricBadgeTile>
                    <View style={{ flex: 1, paddingHorizontal: 12 }}>
                      <Text style={styles.auditTitle}>{sc.title}</Text>
                      <Text style={styles.auditSub}>
                        {sc.statusText} · {sc.accuracy}% accuracy
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.auditPill,
                        sc.ready
                          ? { backgroundColor: T.mint }
                          : { backgroundColor: T.yellow },
                      ]}
                      onPress={() => {
                        setShowReadinessModal(false);
                        router.push('/(tabs)/survival' as any);
                      }}
                    >
                      <Text style={styles.auditPillText}>
                        {sc.ready ? 'Ready' : 'Practice'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* ── Prep Summary Sheet ── */}
        <Modal
          visible={showRecapModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowRecapModal(false)}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>
                  Prep Summary · {trip?.destination || 'Japan'}
                </Text>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setShowRecapModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 14 }}>
                <View style={styles.recapStatsGrid}>
                  <View style={[styles.recapStatBox, { backgroundColor: T.yellowSoft }]}>
                    <Text style={styles.recapStatNum}>{totalPracticedCount}</Text>
                    <Text style={styles.recapStatLabel}>Phrases Practiced</Text>
                  </View>
                  <View style={[styles.recapStatBox, { backgroundColor: T.mintSoft }]}>
                    <Text style={styles.recapStatNum}>{lessonsCompleted}</Text>
                    <Text style={styles.recapStatLabel}>Lessons Completed</Text>
                  </View>
                </View>

                <Text style={[styles.sectionHeading, { fontSize: 16, marginTop: 18 }]}>
                  Essential Phrases Highlighted
                </Text>
                {(learningLanguage === 'Hindi'
                  ? [
                      { text: 'Namaste (नमस्ते) — Hello', category: 'Introduction' },
                      { text: 'Paani dijiye (पानी दीजिए) — Water, please', category: 'Food & Drinks' },
                      { text: 'Station kahaan hai? (स्टेशन कहाँ है?) — Where is the station?', category: 'Transit' },
                      { text: 'Bill laaiye (बिल लाइए) — Bring the bill', category: 'Dining' },
                    ]
                  : [
                      { text: 'Konnichiwa (Hello)', category: 'Introduction' },
                      { text: 'Mizu o kudasai (Water, please)', category: 'Food & Drinks' },
                      { text: 'Eki wa doko desu ka? (Where is the station?)', category: 'Transit' },
                      { text: 'Okaikei o onegaishimasu (The check, please)', category: 'Dining' },
                    ]
                ).map((item) => (
                  <View key={item.text} style={styles.recapListRow}>
                    <CheckCircle2 size={16} color={T.slate} strokeWidth={2.6} />
                    <View style={{ flex: 1, paddingLeft: 10 }}>
                      <Text style={styles.auditTitle}>{item.text}</Text>
                      <Text style={styles.auditSub}>{item.category}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: T.white,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 12 : 22,
    paddingBottom: 118,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popMd,
  },
  userName: {
    fontSize: 21,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  userEmail: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 1,
  },
  editCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  statsBentoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statBentoTile: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  statVal: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateSubtle,
    letterSpacing: 0.7,
    marginTop: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 11,
  },
  sectionHeading: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  editMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.yellowSoft,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
    gap: 4,
  },
  editMiniText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 24,
    ...TravelTheme.shadows.popMd,
  },
  readinessTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  pctStamp: {
    backgroundColor: T.mint,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  readinessBigPct: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  goDotDark: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meterTrack: {
    height: 10,
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: T.mint,
    borderRadius: 999,
  },
  infoListCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popMd,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  infoIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    width: 96,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'right',
  },
  recapRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violetSoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 24,
    ...TravelTheme.shadows.popSm,
  },
  recapTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  milestonesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 11,
    marginBottom: 24,
  },
  milestoneCard: {
    width: '48.3%',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  milestoneTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 10,
  },
  milestoneDesc: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: T.coralSoft,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: T.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 2.5,
    borderColor: T.slate,
    padding: 22,
    maxHeight: '88%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  sheetTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  fieldInput: {
    backgroundColor: T.white,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 13,
    height: 48,
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  styleChip: {
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  styleChipSelected: {
    backgroundColor: T.yellow,
  },
  styleChipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
  },
  styleChipTextSelected: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  savePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    marginTop: 10,
    ...TravelTheme.shadows.button,
  },
  savePrimaryText: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  auditTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  auditSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  auditPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  auditPillText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapStatsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  recapStatBox: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  recapStatNum: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapStatLabel: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  recapListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
});
