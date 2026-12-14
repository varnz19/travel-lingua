import React, { useContext, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge } from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import {
  User,
  Calendar,
  LogOut,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  MapPin,
  Luggage,
  Edit3,
  Save,
  Globe,
  Award,
} from 'lucide-react-native';

const T = TravelTheme.colors;
const CONFETTI_TILES = [T.yellowSoft, T.mintSoft, T.pinkSoft, T.violetSoft];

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
  const [editDestination, setEditDestination] = useState(trip?.destination || 'Tokyo, Japan');
  const [editDepartureDate, setEditDepartureDate] = useState(
    trip?.departureDate || '2026-08-25'
  );
  const [editTripType, setEditTripType] = useState(trip?.purpose || 'Tourism & Vacation');
  const [editLanguage, setEditLanguage] = useState(learningLanguage || 'Japanese');

  const daysRemaining = getDaysUntilDeparture();
  const isTripEnded = daysRemaining === 0;
  const totalPracticedCount = Object.keys(practicedPhrases).length;

  const scenarios = calculateScenarioReadiness();
  const readyCount = scenarios.filter((s: any) => s.ready).length;
  const totalScenarios = scenarios.length;
  const readinessPercentage = Math.round((readyCount / totalScenarios) * 100);

  const getReadinessGrade = (pct: number) => {
    if (pct >= 85) return { grade: 'GRADE A', label: 'Flight Ready', bg: T.mintSoft };
    if (pct >= 65) return { grade: 'GRADE B', label: 'Well Prepared', bg: T.yellowSoft };
    if (pct >= 45) return { grade: 'GRADE C', label: 'Getting Ready', bg: T.pinkSoft };
    return { grade: 'GRADE D', label: 'Needs Practice', bg: T.yellowSoft };
  };

  const readinessGrade = getReadinessGrade(readinessPercentage);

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
      Alert.alert('Updated', 'Your traveler profile and trip settings have been saved.');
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
      title: 'First Steps',
      desc: 'Practiced 1st phrase',
      icon: '👣',
      unlocked: totalPracticedCount > 0,
      iconBg: T.yellowSoft,
    },
    {
      id: 'b2',
      title: 'Destination Ready',
      desc: 'Trip details planned',
      icon: '🇯🇵',
      unlocked: !!trip?.destination,
      iconBg: T.mintSoft,
    },
    {
      id: 'b3',
      title: 'Dining Master',
      desc: 'Practiced food phrases',
      icon: '🍜',
      unlocked: totalPracticedCount >= 3,
      iconBg: T.pinkSoft,
    },
    {
      id: 'b4',
      title: 'Polyglot Voyager',
      desc: 'Active language learner',
      icon: '✈️',
      unlocked: totalPracticedCount >= 5,
      iconBg: T.violetSoft,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* ── Pure White Profile Header Card ───────────── */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarBox}>
              <User size={26} color={T.slate} strokeWidth={2.4} />
            </View>
            <View style={{ flex: 1, paddingLeft: 12 }}>
              <Text style={styles.profileName}>{name || username || 'Traveler'}</Text>
              <Text style={styles.profileEmail}>{email || 'Signed in traveler'}</Text>
            </View>
            <TouchableOpacity style={styles.editIconBtn} onPress={handleOpenEdit}>
              <Edit3 size={15} color={T.slate} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          {/* ── Travel Readiness Card (Pure White) ────────── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Travel Readiness</Text>
            <StickerBadge
              label={`${readinessGrade.grade} • ${readinessGrade.label}`}
              bg={readinessGrade.bg}
              icon={<Award size={11} color={T.slate} strokeWidth={2.4} />}
            />
          </View>

          <AnimatedPressable
            style={styles.readinessCard}
            onPress={() => {
              HapticsManager.light();
              setShowReadinessModal(true);
            }}
          >
            <View style={styles.readinessTopRow}>
              <View style={styles.readinessScoreBox}>
                <Text style={styles.readinessScoreNum}>{readinessPercentage}%</Text>
              </View>
              <View style={styles.readinessMeta}>
                <Text style={styles.readinessMetaTitle}>
                  {readyCount} of {totalScenarios} Categories Mastered
                </Text>
                <Text style={styles.readinessMetaSub}>
                  Phrase coverage & pronunciation scores
                </Text>
              </View>
              <ChevronRight size={18} color={T.slateMuted} strokeWidth={2.3} />
            </View>

            <View style={styles.progressMeterTrack}>
              <View
                style={[
                  styles.progressMeterFill,
                  { width: `${Math.max(6, readinessPercentage)}%` },
                ]}
              />
            </View>

            <View style={styles.scenarioGrid}>
              {scenarios.map((sc: any) => (
                <View key={sc.key} style={styles.scenarioMiniCard}>
                  <View style={styles.scenarioMiniHeader}>
                    <Text style={styles.scenarioMiniIcon}>{sc.icon}</Text>
                    {sc.ready ? (
                      <CheckCircle2 size={13} color={T.mintDark} strokeWidth={2.5} />
                    ) : (
                      <AlertCircle size={13} color={T.yellowDark} strokeWidth={2.5} />
                    )}
                  </View>
                  <Text style={styles.scenarioMiniTitle} numberOfLines={1}>
                    {sc.title.split('&')[0].trim()}
                  </Text>
                  <Text style={styles.scenarioMiniSub}>{sc.statusText}</Text>
                </View>
              ))}
            </View>
          </AnimatedPressable>

          {/* ── Active Trip Profile Card (Pure White) ─────── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Trip Details</Text>
            <TouchableOpacity onPress={handleOpenEdit}>
              <Text style={styles.editLinkText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            {[
              {
                icon: <MapPin size={14} color={T.slate} strokeWidth={2.4} />,
                bg: T.pinkSoft,
                label: 'Destination',
                value: trip?.destination || 'Tokyo, Japan',
              },
              {
                icon: <Calendar size={14} color={T.slate} strokeWidth={2.4} />,
                bg: T.yellowSoft,
                label: 'Departure',
                value: trip?.departureDate || '2026-08-25',
              },
              {
                icon: <Luggage size={14} color={T.slate} strokeWidth={2.4} />,
                bg: T.mintSoft,
                label: 'Style',
                value: trip?.purpose || 'Tourism & Vacation',
              },
              {
                icon: <Globe size={14} color={T.slate} strokeWidth={2.4} />,
                bg: T.violetSoft,
                label: 'Language',
                value: learningLanguage || 'Japanese',
              },
            ].map((row, idx) => (
              <View key={idx} style={styles.infoRow}>
                <View style={[styles.infoIconChip, { backgroundColor: row.bg }]}>
                  {row.icon}
                </View>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue} numberOfLines={1}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          {/* ── Post-Trip Recap Card (Pure White) ─────────── */}
          <AnimatedPressable
            style={styles.recapBannerCard}
            onPress={() => {
              HapticsManager.medium();
              setShowRecapModal(true);
            }}
          >
            <View style={styles.recapIconBox}>
              <Sparkles size={18} color={T.slate} strokeWidth={2.4} />
            </View>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <Text style={styles.recapBannerTitle}>
                {isTripEnded ? 'Trip Recap Ready' : 'Post-Trip Recap'}
              </Text>
              <Text style={styles.recapBannerSub}>
                Review phrases practiced for {trip?.destination || 'Japan'}
              </Text>
            </View>
            <ChevronRight size={18} color={T.slateMuted} strokeWidth={2.3} />
          </AnimatedPressable>

          {/* ── Milestones (Pure White Cards) ─────────────── */}
          <View style={styles.badgeSectionHeader}>
            <Text style={styles.sectionTitle}>Milestones</Text>
            <TouchableOpacity
              style={styles.expandToggleBtn}
              onPress={() => {
                HapticsManager.light();
                setBadgesExpanded(!badgesExpanded);
              }}
            >
              <Text style={styles.expandToggleText}>
                {badgesExpanded ? 'Less' : 'See All'}
              </Text>
              {badgesExpanded ? (
                <ChevronUp size={14} color={T.violetDark} strokeWidth={2.4} />
              ) : (
                <ChevronDown size={14} color={T.violetDark} strokeWidth={2.4} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.badgeGrid}>
            {(badgesExpanded ? milestonesList : milestonesList.slice(0, 2)).map((b) => (
              <AnimatedPressable
                key={b.id}
                style={[styles.badgeCard, !b.unlocked && styles.badgeLocked]}
              >
                <View style={[styles.badgeEmojiCircle, { backgroundColor: b.iconBg }]}>
                  <Text style={styles.badgeIcon}>{b.icon}</Text>
                </View>
                <Text style={styles.badgeTitle}>{b.title}</Text>
                <Text style={styles.badgeDesc}>{b.desc}</Text>
              </AnimatedPressable>
            ))}
          </View>

          {/* ── Logout Button ─────────────────────────────── */}
          <AnimatedPressable style={styles.logoutBtn} onPress={handleLogout}>
            <LogOut size={15} color={T.danger} strokeWidth={2.4} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </AnimatedPressable>
        </ScrollView>

        {/* ── Edit Profile Bottom Sheet ───────────────────── */}
        <Modal
          visible={showEditModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowEditModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.dragHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Profile & Trip</Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowEditModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 14 }}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>FULL NAME</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Sarah Jenkins"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>USERNAME</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editUsername}
                    onChangeText={setEditUsername}
                    placeholder="sarahj"
                    autoCapitalize="none"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>DESTINATION</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editDestination}
                    onChangeText={setEditDestination}
                    placeholder="e.g. Tokyo, Japan"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>DEPARTURE DATE</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editDepartureDate}
                    onChangeText={setEditDepartureDate}
                    placeholder="2026-08-25"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TRIP STYLE</Text>
                  <View style={styles.tripStylesRow}>
                    {TRIP_STYLES.map((styleOption) => {
                      const isSelected = editTripType === styleOption;
                      return (
                        <TouchableOpacity
                          key={styleOption}
                          style={[
                            styles.tripStyleChip,
                            isSelected && styles.tripStyleChipSelected,
                          ]}
                          onPress={() => {
                            HapticsManager.light();
                            setEditTripType(styleOption);
                          }}
                        >
                          <Text
                            style={[
                              styles.tripStyleChipText,
                              isSelected && styles.tripStyleChipTextSelected,
                            ]}
                          >
                            {styleOption}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TARGET LANGUAGE</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editLanguage}
                    onChangeText={setEditLanguage}
                    placeholder="e.g. Japanese"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>
              </ScrollView>

              <AnimatedPressable style={styles.modalSaveBtn} onPress={handleSaveProfile}>
                <Save size={15} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 6 }} />
                <Text style={styles.modalSaveBtnText}>Save Changes</Text>
              </AnimatedPressable>
            </View>
          </View>
        </Modal>

        {/* ── Readiness Audit Bottom Sheet ────────────────── */}
        <Modal
          visible={showReadinessModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowReadinessModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.dragHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Readiness Breakdown</Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowReadinessModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalSub}>
                Evaluated across 8 travel categories for {trip?.destination || 'Japan'}.
              </Text>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                {scenarios.map((sc: any, idx: number) => (
                  <View key={sc.key} style={styles.scenarioDetailItem}>
                    <View
                      style={[
                        styles.scenarioDetailEmojiBox,
                        { backgroundColor: CONFETTI_TILES[idx % 4] },
                      ]}
                    >
                      <Text style={styles.scenarioDetailIconBig}>{sc.icon}</Text>
                    </View>
                    <View style={{ flex: 1, paddingHorizontal: 12 }}>
                      <Text style={styles.scenarioDetailTitle}>{sc.title}</Text>
                      <Text style={styles.scenarioDetailStatus}>
                        {sc.statusText} • {sc.accuracy}% accuracy
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.scenarioBadge,
                        sc.ready
                          ? { backgroundColor: T.mintSoft }
                          : { backgroundColor: T.yellowSoft },
                      ]}
                      onPress={() => {
                        setShowReadinessModal(false);
                        router.push('/(tabs)/survival' as any);
                      }}
                    >
                      <Text style={styles.scenarioBadgeText}>
                        {sc.ready ? 'Mastered' : 'Practice'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>

              <AnimatedPressable
                style={styles.modalCloseBtn}
                onPress={() => setShowReadinessModal(false)}
              >
                <Text style={styles.modalCloseBtnText}>Done</Text>
              </AnimatedPressable>
            </View>
          </View>
        </Modal>

        {/* ── Post-Trip Recap Bottom Sheet ────────────────── */}
        <Modal
          visible={showRecapModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowRecapModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.dragHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Trip Recap: {trip?.destination || 'Japan'}
                </Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowRecapModal(false)}
                >
                  <X size={17} color={T.slate} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                <View style={styles.recapInsightBox}>
                  <Sparkles size={17} color={T.violetDark} strokeWidth={2.4} />
                  <Text style={styles.recapInsightText}>
                    You practiced <Text style={{ fontFamily: 'Outfit_700Bold' }}>Dining & Directions</Text>{' '}
                    phrases most frequently during trip preparation.
                  </Text>
                </View>

                <View style={styles.recapStatsRow}>
                  <View style={styles.recapStatCard}>
                    <Text style={styles.recapStatNum}>{totalPracticedCount}</Text>
                    <Text style={styles.recapStatLabel}>Practiced</Text>
                  </View>
                  <View style={styles.recapStatCard}>
                    <Text style={styles.recapStatNum}>12</Text>
                    <Text style={styles.recapStatLabel}>In Phrasebook</Text>
                  </View>
                </View>

                {[
                  { text: 'Konnichiwa (Hello)', count: '5 times', category: 'Introduction' },
                  {
                    text: 'Mizu o kudasai (Water please)',
                    count: '3 times',
                    category: 'Food & Drinks',
                  },
                  {
                    text: 'Eki wa doko desu ka? (Where is station?)',
                    count: '4 times',
                    category: 'Directions',
                  },
                ].map((item, idx) => (
                  <View key={idx} style={styles.recapItemRow}>
                    <CheckCircle2 size={15} color={T.mintDark} strokeWidth={2.5} />
                    <View style={{ flex: 1, paddingLeft: 10 }}>
                      <Text style={styles.recapItemText}>{item.text}</Text>
                      <Text style={styles.recapItemSub}>
                        {item.category} • {item.count}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>

              <AnimatedPressable
                style={styles.modalCloseBtn}
                onPress={() => setShowRecapModal(false)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </AnimatedPressable>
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
    backgroundColor: T.cream,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 10 : 18,
    paddingBottom: 32,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 18,
    ...TravelTheme.shadows.popSm,
  },
  avatarBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  profileEmail: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  editLinkText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
  },
  readinessCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 18,
    ...TravelTheme.shadows.popSm,
  },
  readinessTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  readinessScoreBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: T.violetSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readinessScoreNum: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessMeta: {
    flex: 1,
  },
  readinessMetaTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  readinessMetaSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  progressMeterTrack: {
    height: 9,
    backgroundColor: T.cream,
    borderRadius: 999,
    marginVertical: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  progressMeterFill: {
    height: '100%',
    backgroundColor: T.mint,
    borderRadius: 999,
  },
  scenarioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  scenarioMiniCard: {
    width: '48.3%',
    backgroundColor: T.cream,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  scenarioMiniHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  scenarioMiniIcon: {
    fontSize: 15,
  },
  scenarioMiniTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  scenarioMiniSub: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 18,
    gap: 10,
    ...TravelTheme.shadows.popSm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIconChip: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    width: 84,
  },
  infoValue: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  recapBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 18,
    ...TravelTheme.shadows.popSm,
  },
  recapIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: T.violetSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapBannerTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  recapBannerSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  badgeSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  expandToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  expandToggleText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 20,
  },
  badgeCard: {
    width: '48.3%',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popSm,
  },
  badgeLocked: {
    opacity: 0.5,
  },
  badgeEmojiCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeIcon: {
    fontSize: 21,
  },
  badgeTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 8,
    marginBottom: 16,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    color: T.danger,
  },

  // Bottom Sheet Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: T.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: T.slate,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '88%',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: T.slateLine,
    alignSelf: 'center',
    marginBottom: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: T.slateLine,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  closeModalCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.cream,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 8,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  tripStylesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tripStyleChip: {
    backgroundColor: T.cream,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  tripStyleChipSelected: {
    backgroundColor: T.violetSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  tripStyleChipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  tripStyleChipTextSelected: {
    fontFamily: 'Outfit_700Bold',
  },
  textInput: {
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginTop: 14,
    ...TravelTheme.shadows.button,
  },
  modalSaveBtnText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  scenarioDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderRadius: 16,
    padding: 11,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  scenarioDetailEmojiBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioDetailIconBig: {
    fontSize: 18,
  },
  scenarioDetailTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  scenarioDetailStatus: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  scenarioBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
  },
  scenarioBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  modalCloseBtn: {
    backgroundColor: T.violet,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    ...TravelTheme.shadows.button,
  },
  modalCloseBtnText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  recapInsightBox: {
    flexDirection: 'row',
    backgroundColor: T.violetSoft,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: T.slate,
  },
  recapInsightText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slate,
    lineHeight: 18,
  },
  recapStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  recapStatCard: {
    flex: 1,
    backgroundColor: T.cream,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  recapStatNum: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapStatLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 1,
  },
  recapItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderRadius: 14,
    padding: 11,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  recapItemText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  recapItemSub: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
});
