import React, { useContext, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  Image,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge, GeoDecorator } from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import {
  Plane,
  ArrowRight,
  MapPin,
  Calendar,
  Volume2,
  VolumeX,
  Languages,
  Camera,
  MessageSquare,
  Sparkles,
} from 'lucide-react-native';
import { ttsService } from '../../services/ttsService';
import { getApiBaseUrl } from '../../services/apiConfig';

const T = TravelTheme.colors;

const DINING_CARD_IMG = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80';
const TRANSIT_CARD_IMG = 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=600&q=80';
const SHOPPING_CARD_IMG = 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=600&q=80';
const HOTEL_CARD_IMG = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80';

export default function HomeScreen() {
  const router = useRouter();
  const {
    name,
    username,
    trip,
    getDaysUntilDeparture,
  } = useContext(ProfileContext);

  const [refreshing, setRefreshing] = useState(false);
  const [isPlayingDailyAudio, setIsPlayingDailyAudio] = useState(false);

  const [dailyPhrase, setDailyPhrase] = useState({
    japanese: 'Arigatou gozaimasu (ありがとうございます)',
    english: 'Thank you very much (Polite & universal)',
    pronunciation: 'ah-ree-gah-toh goh-zah-ee-mahs',
    audio_text: 'Arigatou gozaimasu',
  });

  const fetchDailyPhrase = useCallback(async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/v1/phrases/daily`);
      if (res.ok) {
        const data = await res.json();
        setDailyPhrase(data);
      }
    } catch (_err) {}
  }, []);

  React.useEffect(() => {
    fetchDailyPhrase();
  }, [fetchDailyPhrase]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    HapticsManager.light();
    fetchDailyPhrase();
    setTimeout(() => setRefreshing(false), 800);
  }, [fetchDailyPhrase]);

  const daysRemaining = getDaysUntilDeparture();

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const handleToggleDailyAudio = async () => {
    if (isPlayingDailyAudio) {
      HapticsManager.light();
      await ttsService.stop();
      setIsPlayingDailyAudio(false);
      return;
    }

    HapticsManager.medium();
    setIsPlayingDailyAudio(true);

    await ttsService.speak(dailyPhrase.audio_text || 'Arigatou gozaimasu', {
      language: 'ja',
      rate: 0.85,
      onStart: () => setIsPlayingDailyAudio(true),
      onDone: () => setIsPlayingDailyAudio(false),
      onStopped: () => setIsPlayingDailyAudio(false),
      onError: () => setIsPlayingDailyAudio(false),
    });
  };

  const situations = [
    {
      category: 'restaurants',
      tag: 'DINING',
      title: 'Menus, water & ordering',
      image: DINING_CARD_IMG,
      tagBg: T.yellow,
    },
    {
      category: 'airport',
      tag: 'TRANSIT',
      title: 'Gates, subway & taxis',
      image: TRANSIT_CARD_IMG,
      tagBg: T.mint,
    },
    {
      category: 'shops',
      tag: 'SHOPPING',
      title: 'Prices & tax-free cards',
      image: SHOPPING_CARD_IMG,
      tagBg: T.pink,
    },
    {
      category: 'hotel',
      tag: 'HOTEL',
      title: 'Check-in & luggage hold',
      image: HOTEL_CARD_IMG,
      tagBg: T.violetSoft,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={T.violet}
              colors={[T.violet]}
            />
          }
        >
          {/* ── Mobile App Top Header ──────────────────────── */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.greetingSub}>{getGreeting()}</Text>
              <Text style={styles.greetingName} numberOfLines={1}>
                {name || username || 'Traveler'}
              </Text>
            </View>
            <View style={styles.destinationBadge}>
              <View style={styles.pinDot}>
                <MapPin size={12} color={T.slate} strokeWidth={2.5} />
              </View>
              <Text style={styles.destinationBadgeText}>
                {trip?.destination || 'Tokyo, Japan'}
              </Text>
            </View>
          </View>

          {/* ── Clean White Geometric Flight Countdown Card ── */}
          <View style={styles.heroCard}>
            <GeoDecorator variant="hero" />

            <View style={styles.heroTopRow}>
              <StickerBadge
                label="UPCOMING TRIP"
                bg={T.violetSoft}
                icon={<Plane size={11} color={T.slate} strokeWidth={2.5} />}
              />
              <View style={styles.datePill}>
                <Calendar size={12} color={T.slateSubtle} strokeWidth={2.3} />
                <Text style={styles.departureDateText}>
                  {trip?.departureDate || '2026-08-25'}
                </Text>
              </View>
            </View>

            <View style={styles.countdownRow}>
              <View style={styles.countdownTile}>
                <Text style={styles.countdownNumber}>{daysRemaining}</Text>
              </View>
              <View style={styles.countdownLabelBox}>
                <Text style={styles.countdownDaysText}>DAYS UNTIL DEPARTURE</Text>
                <Text style={styles.countdownTargetText}>
                  {trip?.destination || 'Tokyo, Japan'}
                </Text>
              </View>
            </View>

            <AnimatedPressable
              style={styles.heroCtaBtn}
              onPress={() => {
                HapticsManager.medium();
                router.push('/(tabs)/survival' as any);
              }}
            >
              <Text style={styles.heroCtaText}>Browse Essential Phrases</Text>
              <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.6} />
            </AnimatedPressable>
          </View>

          {/* ── Daily Travel Phrase Card (White Surface) ───── */}
          <View style={styles.dailyPhraseCard}>
            <View style={styles.dailyHeaderRow}>
              <StickerBadge
                label="DAILY PHRASE"
                bg={T.pinkSoft}
                icon={<Sparkles size={11} color={T.slate} strokeWidth={2.4} />}
              />
              <TouchableOpacity
                style={[
                  styles.audioPillBtn,
                  isPlayingDailyAudio && styles.audioPillBtnActive,
                ]}
                onPress={handleToggleDailyAudio}
              >
                {isPlayingDailyAudio ? (
                  <VolumeX size={13} color="#FFFFFF" strokeWidth={2.4} />
                ) : (
                  <Volume2 size={13} color={T.slate} strokeWidth={2.4} />
                )}
                <Text
                  style={[
                    styles.audioPillText,
                    isPlayingDailyAudio && styles.audioPillTextActive,
                  ]}
                >
                  {isPlayingDailyAudio ? 'Stop' : 'Listen'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.dailyJapaneseText}>{dailyPhrase.japanese}</Text>

            <View
              style={[
                styles.dailyEnglishBox,
                isPlayingDailyAudio && styles.dailyEnglishBoxActive,
              ]}
            >
              <Text style={styles.dailyEnglishLabel}>MEANING</Text>
              <Text style={styles.dailyEnglishText}>{dailyPhrase.english}</Text>
            </View>

            <Text style={styles.dailyPhonetic}>🗣️ {dailyPhrase.pronunciation}</Text>
          </View>

          {/* ── Quick Tools Strip (Pure White Cards) ───────── */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.toolGrid}>
            <AnimatedPressable
              style={styles.toolCard}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/practice' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.violet }]}>
                <Languages size={18} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Translate</Text>
              <Text style={styles.toolSub}>Voice & text</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.toolCard}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/practice' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.yellow }]}>
                <Camera size={18} color={T.slate} strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Scan Sign</Text>
              <Text style={styles.toolSub}>Camera OCR</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.toolCard}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/simulate' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.mint }]}>
                <MessageSquare size={18} color={T.slate} strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Roleplay</Text>
              <Text style={styles.toolSub}>AI dialogues</Text>
            </AnimatedPressable>
          </View>

          {/* ── Travel Situations 2x2 Grid (White Cards) ───── */}
          <Text style={styles.sectionTitle}>Travel Situations</Text>
          <View style={styles.scenesGrid}>
            {situations.map((s) => (
              <AnimatedPressable
                key={s.category}
                style={styles.sceneCard}
                onPress={() => {
                  HapticsManager.light();
                  router.push({
                    pathname: '/(tabs)/survival',
                    params: { category: s.category },
                  } as any);
                }}
              >
                <View style={styles.sceneThumbWrap}>
                  <Image source={{ uri: s.image }} style={styles.sceneImage} />
                  <View style={[styles.sceneTag, { backgroundColor: s.tagBg }]}>
                    <Text style={styles.sceneCategory}>{s.tag}</Text>
                  </View>
                </View>
                <Text style={styles.sceneTitle} numberOfLines={2}>
                  {s.title}
                </Text>
              </AnimatedPressable>
            ))}
          </View>
        </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greetingSub: {
    fontSize: 11,
    color: T.slateMuted,
    fontFamily: 'Outfit_700Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  greetingName: {
    fontSize: 23,
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
    letterSpacing: -0.4,
  },
  destinationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 6,
  },
  pinDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: T.mint,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destinationBadgeText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },

  // Clean White Hero Card
  heroCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 14,
    ...TravelTheme.shadows.popMd,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slateLine,
    gap: 5,
  },
  departureDateText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countdownTile: {
    backgroundColor: T.yellow,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: T.slate,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 64,
    alignItems: 'center',
  },
  countdownNumber: {
    fontSize: 32,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    lineHeight: 36,
  },
  countdownLabelBox: {
    flex: 1,
  },
  countdownDaysText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.7,
  },
  countdownTargetText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 1,
  },
  heroCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    height: 46,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  heroCtaText: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },

  // Daily Phrase Card
  dailyPhraseCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 20,
    ...TravelTheme.shadows.popMd,
  },
  dailyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  audioPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mintSoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 5,
  },
  audioPillBtnActive: {
    backgroundColor: T.violet,
  },
  audioPillText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  audioPillTextActive: {
    color: '#FFFFFF',
  },
  dailyJapaneseText: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 8,
    lineHeight: 23,
  },
  dailyEnglishBox: {
    backgroundColor: T.cream,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: T.slateLine,
    marginBottom: 8,
  },
  dailyEnglishBoxActive: {
    backgroundColor: T.violetSoft,
    borderColor: T.violet,
  },
  dailyEnglishLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  dailyEnglishText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  dailyPhonetic: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },

  sectionTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 10,
  },

  // Quick Actions Row
  toolGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  toolCard: {
    flex: 1,
    backgroundColor: T.white,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popSm,
  },
  toolIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  toolTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    textAlign: 'center',
  },
  toolSub: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    textAlign: 'center',
    marginTop: 1,
  },

  // Travel Situations Grid
  scenesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  sceneCard: {
    width: '48.3%',
    backgroundColor: T.white,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: T.slate,
    padding: 8,
    ...TravelTheme.shadows.popSm,
  },
  sceneThumbWrap: {
    height: 84,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: T.slateLine,
    position: 'relative',
    marginBottom: 8,
  },
  sceneImage: {
    width: '100%',
    height: '100%',
  },
  sceneTag: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
  },
  sceneCategory: {
    fontSize: 8.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    letterSpacing: 0.5,
  },
  sceneTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_600SemiBold',
    color: T.slate,
    paddingHorizontal: 4,
    paddingBottom: 2,
    lineHeight: 16,
  },
});
