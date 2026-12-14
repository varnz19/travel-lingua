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
    if (pct >= 85) return { grade: 'GRADE A', label: 'Flight Ready', bg: T.mint };
    if (pct >= 65) return { grade: 'GRADE B', label: 'Well Prepared', bg: T.yellow };
    if (pct >= 45) return { grade: 'GRADE C', label: 'Getting Ready', bg: T.pink };
    return { grade: 'GRADE D', label: 'Needs Practice', bg: T.yellow };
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
      bg: T.yellowSoft,
    },
    {
      id: 'b2',
      title: 'Destination Ready',
      desc: 'Trip details planned',
      icon: '🇯🇵',
      unlocked: !!trip?.destination,
      bg: T.mintSoft,
    },
    {
      id: 'b3',
      title: 'Dining Master',
      desc: 'Practiced food phrases',
      icon: '🍜',
      unlocked: totalPracticedCount >= 3,
      bg: T.pinkSoft,
    },
    {
      id: 'b4',
      title: 'Polyglot Voyager',
      desc: 'Active language learner',
      icon: '✈️',
      unlocked: totalPracticedCount >= 5,
      bg: T.violetSoft,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.profileHeader}>
            <View style={styles.profileHeaderStrip} />
            <View style={styles.avatarBox}>
              <User size={28} color={T.slate} strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1, paddingLeft: 14 }}>
              <Text style={styles.profileName}>{name || username || 'Traveler'}</Text>
              <Text style={styles.profileEmail}>{email || 'Signed in traveler'}</Text>
            </View>
            <TouchableOpacity style={styles.editIconBtn} onPress={handleOpenEdit}>
              <Edit3 size={16} color={T.slate} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Travel Readiness</Text>
            <StickerBadge
              label={`${readinessGrade.grade} • ${readinessGrade.label}`}
              bg={readinessGrade.bg}
              tilt={1.5}
              icon={<Award size={11} color={T.slate} strokeWidth={2.5} />}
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
                <Text style={styles.readinessScoreSub}>READY</Text>
              </View>
              <View style={styles.readinessMeta}>
                <Text style={styles.readinessMetaTitle}>
                  {readyCount} of {totalScenarios} Categories Mastered
                </Text>
                <Text style={styles.readinessMetaSub}>
                  Phrase coverage & native pronunciation scores
                </Text>
              </View>
              <View style={styles.chevronDot}>
                <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.8} />
              </View>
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
                <View
                  key={sc.key}
                  style={[
                    styles.scenarioMiniCard,
                    sc.ready ? styles.scenarioMiniCardReady : styles.scenarioMiniCardWarn,
                  ]}
                >
                  <View style={styles.scenarioMiniHeader}>
                    <Text style={styles.scenarioMiniIcon}>{sc.icon}</Text>
                    {sc.ready ? (
                      <CheckCircle2 size={14} color={T.slate} strokeWidth={2.6} />
                    ) : (
                      <AlertCircle size={14} color={T.slate} strokeWidth={2.6} />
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

          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Active Trip Profile</Text>
            <TouchableOpacity style={styles.editPillBtn} onPress={handleOpenEdit}>
              <Text style={styles.editLinkText}>Edit Trip</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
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
                label: 'Trip Style',
                value: trip?.purpose || 'Tourism & Vacation',
              },
              {
                icon: <Globe size={15} color={T.slate} strokeWidth={2.5} />,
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

          <AnimatedPressable
            style={styles.recapBannerCard}
            onPress={() => {
              HapticsManager.medium();
              setShowRecapModal(true);
            }}
          >
            <View style={styles.recapIconBox}>
              <Sparkles size={19} color={T.slate} strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1, paddingHorizontal: 12 }}>
              <Text style={styles.recapBannerTitle}>
                {isTripEnded ? '🎉 Trip Recap Available' : '✈️ Post-Trip Recap'}
              </Text>
              <Text style={styles.recapBannerSub}>
                Review phrases used vs. prepared for {trip?.destination || 'Japan'}.
              </Text>
            </View>
            <View style={styles.recapArrowDot}>
              <ChevronRight size={15} color={T.slate} strokeWidth={2.8} />
            </View>
          </AnimatedPressable>

          <View style={styles.badgeSectionHeader}>
            <Text style={styles.sectionTitle}>Travel Milestones</Text>
            <TouchableOpacity
              style={styles.expandToggleBtn}
              onPress={() => {
                HapticsManager.light();
                setBadgesExpanded(!badgesExpanded);
              }}
            >
              <Text style={styles.expandToggleText}>
                {badgesExpanded ? 'Collapse' : 'Show All'}
              </Text>
              {badgesExpanded ? (
                <ChevronUp size={14} color={T.slate} strokeWidth={2.6} />
              ) : (
                <ChevronDown size={14} color={T.slate} strokeWidth={2.6} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.badgeGrid}>
            {(badgesExpanded ? milestonesList : milestonesList.slice(0, 2)).map((b) => (
              <AnimatedPressable
                key={b.id}
                style={[
                  styles.badgeCard,
                  { backgroundColor: b.bg },
                  !b.unlocked && styles.badgeLocked,
                ]}
              >
                <View style={styles.badgeEmojiCircle}>
                  <Text style={styles.badgeIcon}>{b.icon}</Text>
                </View>
                <Text style={styles.badgeTitle}>{b.title}</Text>
                <Text style={styles.badgeDesc}>{b.desc}</Text>
              </AnimatedPressable>
            ))}
          </View>

          <AnimatedPressable style={styles.logoutBtn} onPress={handleLogout}>
            <LogOut size={16} color={T.slate} strokeWidth={2.5} />
            <Text style={styles.logoutText}>Log Out of Account</Text>
          </AnimatedPressable>
        </ScrollView>

        <Modal
          visible={showEditModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowEditModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Traveler Profile</Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowEditModal(false)}
                >
                  <X size={18} color={T.slate} strokeWidth={2.6} />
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
                  <Text style={styles.inputLabel}>DESTINATION CITY / COUNTRY</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editDestination}
                    onChangeText={setEditDestination}
                    placeholder="e.g. Tokyo, Japan"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>DEPARTURE DATE (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editDepartureDate}
                    onChangeText={setEditDepartureDate}
                    placeholder="2026-08-25"
                    placeholderTextColor={T.slateMuted}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TRIP STYLE / PURPOSE</Text>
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
                  <TextInput
                    style={[styles.textInput, { marginTop: 10 }]}
                    value={editTripType}
                    onChangeText={setEditTripType}
                    placeholder="Or type custom trip style..."
                    placeholderTextColor={T.slateMuted}
                  />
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
                <Save size={16} color="#FFFFFF" strokeWidth={2.5} style={{ marginRight: 8 }} />
                <Text style={styles.modalSaveBtnText}>Save Changes</Text>
              </AnimatedPressable>
            </View>
          </View>
        </Modal>

        <Modal
          visible={showReadinessModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowReadinessModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Travel Readiness Audit</Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowReadinessModal(false)}
                >
                  <X size={18} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalSub}>
                Evaluated across 8 essential travel categories for your trip to{' '}
                {trip?.destination || 'Japan'}.
              </Text>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 14 }}>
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
                          ? { backgroundColor: T.mint }
                          : { backgroundColor: T.yellow },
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
                <Text style={styles.modalCloseBtnText}>Close Audit</Text>
              </AnimatedPressable>
            </View>
          </View>
        </Modal>

        <Modal
          visible={showRecapModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowRecapModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Post-Trip Recap: {trip?.destination || 'Japan'}
                </Text>
                <TouchableOpacity
                  style={styles.closeModalCircle}
                  onPress={() => setShowRecapModal(false)}
                >
                  <X size={18} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 14 }}>
                <View style={styles.recapInsightBox}>
                  <Sparkles size={18} color={T.slate} strokeWidth={2.5} />
                  <Text style={styles.recapInsightText}>
                    💡 <Text style={{ fontFamily: 'Outfit_800ExtraBold' }}>Trip Insight:</Text>{' '}
                    You practiced{' '}
                    <Text style={{ fontFamily: 'Outfit_800ExtraBold' }}>
                      Dining & Directions
                    </Text>{' '}
                    phrases most frequently during this trip prep window.
                  </Text>
                </View>

                <View style={styles.recapStatsRow}>
                  <View style={[styles.recapStatCard, { backgroundColor: T.yellowSoft }]}>
                    <Text style={styles.recapStatNum}>{totalPracticedCount}</Text>
                    <Text style={styles.recapStatLabel}>Phrases Practiced</Text>
                  </View>
                  <View style={[styles.recapStatCard, { backgroundColor: T.mintSoft }]}>
                    <Text style={styles.recapStatNum}>12</Text>
                    <Text style={styles.recapStatLabel}>Available in Phrasebook</Text>
                  </View>
                </View>

                <Text
                  style={[styles.sectionTitle, { fontSize: 16, marginTop: 8, marginBottom: 10 }]}
                >
                  Prepared Phrases
                </Text>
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
                  {
                    text: 'Menyuu o onegaishimasu (Menu please)',
                    count: '2 times',
                    category: 'Restaurants',
                  },
                ].map((item, idx) => (
                  <View key={idx} style={styles.recapItemRow}>
                    <View style={styles.recapCheckDot}>
                      <CheckCircle2 size={14} color={T.slate} strokeWidth={2.6} />
                    </View>
                    <View style={{ flex: 1, paddingLeft: 10 }}>
                      <Text style={styles.recapItemText}>{item.text}</Text>
                      <Text style={styles.recapItemSub}>
                        {item.category} • Practiced {item.count}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>

              <AnimatedPressable
                style={styles.modalCloseBtn}
                onPress={() => setShowRecapModal(false)}
              >
                <Text style={styles.modalCloseBtnText}>Close Post-Trip Recap</Text>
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
    paddingTop: Platform.OS === 'ios' ? 14 : 22,
    paddingBottom: 118,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    paddingTop: 22,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popMd,
  },
  profileHeaderStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: T.pink,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  avatarBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    ...TravelTheme.shadows.popSm,
  },
  profileName: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  profileEmail: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  editIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.mint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  editPillBtn: {
    backgroundColor: T.yellow,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  editLinkText: {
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
    marginBottom: 20,
    ...TravelTheme.shadows.popMd,
  },
  readinessTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  readinessScoreBox: {
    backgroundColor: T.yellow,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    transform: [{ rotate: '-2deg' }],
    ...TravelTheme.shadows.popSm,
  },
  readinessScoreNum: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessScoreSub: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.7,
  },
  readinessMeta: {
    flex: 1,
  },
  readinessMetaTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  readinessMetaSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  chevronDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.violet,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressMeterTrack: {
    height: 12,
    backgroundColor: T.cream,
    borderRadius: 999,
    marginVertical: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
  },
  progressMeterFill: {
    height: '100%',
    backgroundColor: T.mint,
    borderRightWidth: 2,
    borderRightColor: T.slate,
  },
  scenarioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  scenarioMiniCard: {
    width: '48%',
    borderRadius: 16,
    padding: 10,
    borderWidth: 2,
    borderColor: T.slate,
  },
  scenarioMiniCardReady: {
    backgroundColor: T.mintSoft,
  },
  scenarioMiniCardWarn: {
    backgroundColor: T.yellowSoft,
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
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scenarioMiniSub: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  card: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 20,
    gap: 10,
    ...TravelTheme.shadows.popMd,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIconChip: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    width: 88,
  },
  infoValue: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violetSoft,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 20,
    ...TravelTheme.shadows.popMd,
  },
  recapIconBox: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  recapBannerTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapBannerSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  recapArrowDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.pink,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  expandToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 4,
  },
  expandToggleText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 20,
  },
  badgeCard: {
    width: '48%',
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popMd,
  },
  badgeLocked: {
    opacity: 0.55,
  },
  badgeEmojiCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  badgeIcon: {
    fontSize: 22,
  },
  badgeTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.coralSoft,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    marginBottom: 20,
    ...TravelTheme.shadows.button,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: T.cream,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 2.5,
    borderColor: T.slate,
    padding: 22,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  modalTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  closeModalCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 8,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  tripStylesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tripStyleChip: {
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  tripStyleChipSelected: {
    backgroundColor: T.yellow,
    borderWidth: 2,
    ...TravelTheme.shadows.popSm,
  },
  tripStyleChipText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  tripStyleChipTextSelected: {
    fontFamily: 'Outfit_800ExtraBold',
  },
  textInput: {
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    marginTop: 14,
    ...TravelTheme.shadows.button,
  },
  modalSaveBtnText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  scenarioDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 12,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  scenarioDetailEmojiBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioDetailIconBig: {
    fontSize: 19,
  },
  scenarioDetailTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scenarioDetailStatus: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  scenarioBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  scenarioBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  modalCloseBtn: {
    backgroundColor: T.violet,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    marginTop: 14,
    ...TravelTheme.shadows.button,
  },
  modalCloseBtnText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  recapInsightBox: {
    flexDirection: 'row',
    backgroundColor: T.pinkSoft,
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
    gap: 8,
    borderWidth: 2,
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
    gap: 12,
    marginBottom: 14,
  },
  recapStatCard: {
    flex: 1,
    borderRadius: 20,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  recapStatNum: {
    fontSize: 24,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recapStatLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 2,
    textAlign: 'center',
  },
  recapItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 18,
    padding: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: T.slate,
  },
  recapCheckDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapItemText: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  recapItemSub: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
});
