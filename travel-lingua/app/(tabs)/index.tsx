import React, { useCallback, useContext, useState } from 'react';
import {
  Image,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Calendar,
  Camera,
  Languages,
  MapPin,
  MessageSquare,
  Plane,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import {
  GeoDecorator,
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import {
  CourseLanguageCode,
  resolveCourseLanguage,
  splitPhraseDisplay,
} from '../../services/survivalService';
import { ttsService } from '../../services/ttsService';
import { getApiBaseUrl } from '../../services/apiConfig';

const T = TravelTheme.colors;

const DINING_CARD_IMG =
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80';
const TRANSIT_CARD_IMG =
  'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=600&q=80';
const SHOPPING_CARD_IMG =
  'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=600&q=80';
const HOTEL_CARD_IMG =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80';

const DEFAULT_DAILY_PHRASES: Record<
  CourseLanguageCode,
  {
    japanese: string;
    english: string;
    pronunciation: string;
    audio_text: string;
  }
> = {
  ja: {
    japanese: 'Arigatou gozaimasu (ありがとうございます)',
    english: 'Thank you very much',
    pronunciation: 'ah-ree-gah-toh goh-zah-ee-mahs',
    audio_text: 'ありがとうございます',
  },
  hi: {
    japanese: 'Bahut dhanyavaad (बहुत धन्यवाद)',
    english: 'Thank you very much',
    pronunciation: 'buh-hoot dhun-yuh-vaad',
    audio_text: 'बहुत धन्यवाद',
  },
};

export default function HomeScreen() {
  const router = useRouter();
  const {
    name,
    username,
    trip,
    learningLanguage = 'Japanese',
    updateProfile,
    getDaysUntilDeparture,
  } = useContext(ProfileContext);

  const langCode = resolveCourseLanguage(learningLanguage);

  const [refreshing, setRefreshing] = useState(false);
  const [isPlayingDailyAudio, setIsPlayingDailyAudio] = useState(false);

  const [dailyPhrase, setDailyPhrase] = useState(DEFAULT_DAILY_PHRASES[langCode]);

  const fetchDailyPhrase = useCallback(async (targetLang: CourseLanguageCode) => {
    setDailyPhrase(DEFAULT_DAILY_PHRASES[targetLang]);
    try {
      const res = await fetch(
        `${getApiBaseUrl()}/api/v1/phrases/daily?lang=${targetLang}`
      );
      if (res.ok) {
        const data = await res.json();
        setDailyPhrase(data);
      }
    } catch (_err) {}
  }, []);

  React.useEffect(() => {
    fetchDailyPhrase(langCode);
  }, [fetchDailyPhrase, langCode]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    HapticsManager.light();
    fetchDailyPhrase(langCode);
    setTimeout(() => setRefreshing(false), 600);
  }, [fetchDailyPhrase, langCode]);

  const daysRemaining = getDaysUntilDeparture();

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'GOOD MORNING';
    if (h < 17) return 'GOOD AFTERNOON';
    return 'GOOD EVENING';
  };

  const dailyDisplay = splitPhraseDisplay(dailyPhrase.japanese);

  const handleToggleDailyAudio = async () => {
    if (isPlayingDailyAudio) {
      HapticsManager.light();
      await ttsService.stop();
      setIsPlayingDailyAudio(false);
      return;
    }

    HapticsManager.light();
    setIsPlayingDailyAudio(true);

    await ttsService.speak(
      dailyDisplay.japanese ||
        dailyPhrase.audio_text ||
        DEFAULT_DAILY_PHRASES[langCode].audio_text,
      {
        language: langCode,
        rate: 0.88,
        onStart: () => setIsPlayingDailyAudio(true),
        onDone: () => setIsPlayingDailyAudio(false),
        onStopped: () => setIsPlayingDailyAudio(false),
        onError: () => setIsPlayingDailyAudio(false),
      }
    );
  };

  const situations = [
    {
      category: 'restaurants',
      tag: 'DINING',
      tagBg: T.yellow,
      title: 'Menus, ordering & check',
      image: DINING_CARD_IMG,
    },
    {
      category: 'airport',
      tag: 'TRANSIT',
      tagBg: T.mint,
      title: 'Gates, subway & taxis',
      image: TRANSIT_CARD_IMG,
    },
    {
      category: 'shops',
      tag: 'SHOPPING',
      tagBg: T.pink,
      title: 'Prices & tax-free cards',
      image: SHOPPING_CARD_IMG,
    },
    {
      category: 'hotel',
      tag: 'LODGING',
      tagBg: T.violetSoft,
      title: 'Check-in & luggage hold',
      image: HOTEL_CARD_IMG,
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
          {/* ── Top Bar ── */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.greetingSub}>{getGreeting()}</Text>
              <Text style={styles.greetingName} numberOfLines={1}>
                {name || username || 'Traveler'}
              </Text>
            </View>

            <View style={styles.headerControlsRow}>
              <View style={styles.langTogglePill}>
                {(
                  [
                    { code: 'ja', label: 'JP', name: 'Japanese' },
                    { code: 'hi', label: 'HI', name: 'Hindi' },
                  ] as const
                ).map((item) => {
                  const active = langCode === item.code;
                  return (
                    <TouchableOpacity
                      key={item.code}
                      activeOpacity={0.85}
                      onPress={() => {
                        if (active) return;
                        HapticsManager.medium();
                        ttsService.stop();
                        setIsPlayingDailyAudio(false);
                        if (typeof updateProfile === 'function') {
                          updateProfile({ learningLanguage: item.name });
                        }
                      }}
                      style={[
                        styles.langToggleSeg,
                        active && styles.langToggleSegActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.langToggleText,
                          active && styles.langToggleTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.destPill}>
                <View style={styles.pinDot}>
                  <MapPin size={12} color={T.slate} strokeWidth={2.5} />
                </View>
                <Text style={styles.destPillText} numberOfLines={1}>
                  {trip?.destination ||
                    (langCode === 'hi' ? 'New Delhi, India' : 'Tokyo, Japan')}
                </Text>
              </View>
            </View>
          </View>

          {/* ── Playful Geometric Electric Violet Hero Poster ── */}
          <View style={styles.heroCard}>
            <GeoDecorator variant="hero" />

            <View style={styles.heroTopRow}>
              <StickerBadge
                label="FLIGHT COUNTDOWN"
                bg={T.yellow}
                tilt={-1.5}
                icon={<Plane size={11} color={T.slate} strokeWidth={2.6} />}
              />
              <View style={styles.datePill}>
                <Calendar size={11} color={T.slate} strokeWidth={2.4} />
                <Text style={styles.datePillText}>
                  {trip?.departureDate || '2026-08-25'}
                </Text>
              </View>
            </View>

            <View style={styles.countdownRow}>
              <View style={styles.countdownStamp}>
                <Text style={styles.countdownNumber}>{daysRemaining}</Text>
              </View>
              <View style={{ flex: 1, paddingRight: 30 }}>
                <Text style={styles.countdownLabel}>DAYS TO TAKEOFF</Text>
                <Text style={styles.countdownTarget}>
                  Next stop:{' '}
                  {trip?.destination ||
                    (langCode === 'hi' ? 'New Delhi, India' : 'Tokyo, Japan')}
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
              <Text style={styles.heroCtaText}>Continue Learning</Text>
              <View style={styles.heroCtaArrow}>
                <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.8} />
              </View>
            </AnimatedPressable>
          </View>

          {/* ── Daily Expression Card ── */}
          <View style={styles.dailyCard}>
            <View style={styles.dailyTopRow}>
              <StickerBadge label="DAILY PHRASE" bg={T.pink} tilt={-1} />
              <TouchableOpacity
                style={[
                  styles.audioPillBtn,
                  isPlayingDailyAudio && { backgroundColor: T.violet },
                ]}
                onPress={handleToggleDailyAudio}
              >
                {isPlayingDailyAudio ? (
                  <VolumeX size={14} color="#FFFFFF" strokeWidth={2.5} />
                ) : (
                  <Volume2 size={14} color={T.slate} strokeWidth={2.5} />
                )}
                <Text
                  style={[
                    styles.audioPillText,
                    isPlayingDailyAudio && { color: '#FFFFFF' },
                  ]}
                >
                  {isPlayingDailyAudio ? 'Stop' : 'Listen'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.dailyScript}>{dailyDisplay.japanese}</Text>
            {dailyDisplay.romaji !== dailyDisplay.japanese && (
              <Text style={styles.dailyRomaji}>{dailyDisplay.romaji}</Text>
            )}
            <Text style={styles.dailyMeaning}>{dailyPhrase.english}</Text>
            <View style={styles.phoneticTag}>
              <Text style={styles.phoneticTagText}>{dailyPhrase.pronunciation}</Text>
            </View>
          </View>

          {/* ── Quick Tools 3-Column Geometric Row ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Travel Toolkit</Text>
          </View>

          <View style={styles.toolsRow}>
            <AnimatedPressable
              style={styles.toolTile}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/practice' as any);
              }}
            >
              <GeometricBadgeTile index={0} size={42}>
                <Languages size={19} color={T.slate} strokeWidth={2.4} />
              </GeometricBadgeTile>
              <Text style={styles.toolTitle}>Translate</Text>
              <Text style={styles.toolCaption}>Speech & text</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.toolTile}
              onPress={() => {
                HapticsManager.light();
                router.push({
                  pathname: '/(tabs)/practice',
                  params: { mode: 'camera' },
                } as any);
              }}
            >
              <GeometricBadgeTile index={1} size={42}>
                <Camera size={19} color={T.slate} strokeWidth={2.4} />
              </GeometricBadgeTile>
              <Text style={styles.toolTitle}>Scan Sign</Text>
              <Text style={styles.toolCaption}>Menu OCR</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.toolTile}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/simulate' as any);
              }}
            >
              <GeometricBadgeTile index={2} size={42}>
                <MessageSquare size={19} color={T.slate} strokeWidth={2.4} />
              </GeometricBadgeTile>
              <Text style={styles.toolTitle}>Roleplay</Text>
              <Text style={styles.toolCaption}>Dialogues</Text>
            </AnimatedPressable>
          </View>

          {/* ── Essential Situations 2x2 Bento Grid ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>Key Situations</Text>
            <TouchableOpacity
              style={styles.seeAllPill}
              onPress={() => router.push('/(tabs)/survival' as any)}
            >
              <Text style={styles.seeAllText}>All Units →</Text>
            </TouchableOpacity>
          </View>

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
                <View style={styles.sceneImageFrame}>
                  <Image source={{ uri: s.image }} style={styles.sceneImage} />
                </View>
                <View style={styles.sceneBody}>
                  <View style={[styles.sceneTagPill, { backgroundColor: s.tagBg }]}>
                    <Text style={styles.sceneTagText}>{s.tag}</Text>
                  </View>
                  <Text style={styles.sceneTitle} numberOfLines={2}>
                    {s.title}
                  </Text>
                </View>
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
    backgroundColor: T.white,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 12 : 22,
    paddingBottom: 118,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  greetingSub: {
    fontSize: 10.5,
    color: T.slateMuted,
    fontFamily: 'Outfit_800ExtraBold',
    letterSpacing: 0.9,
  },
  greetingName: {
    fontSize: 28,
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
    letterSpacing: -0.6,
    marginTop: 1,
  },
  headerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  langTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 2,
    ...TravelTheme.shadows.popXs,
  },
  langToggleSeg: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  langToggleSegActive: {
    backgroundColor: T.yellow,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  langToggleText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  langToggleTextActive: {
    color: T.slate,
  },
  destPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popXs,
  },
  pinDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  heroCard: {
    backgroundColor: T.violet,
    borderRadius: 26,
    padding: 20,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 18,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popLg,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
  },
  datePillText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  countdownStamp: {
    backgroundColor: T.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '-2deg' }],
    ...TravelTheme.shadows.popSm,
  },
  countdownNumber: {
    fontSize: 36,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -1,
  },
  countdownLabel: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.yellow,
    letterSpacing: 0.8,
  },
  countdownTarget: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#FFFFFF',
    marginTop: 2,
  },
  heroCtaBtn: {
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
  heroCtaText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  heroCtaArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 24,
    ...TravelTheme.shadows.popMd,
  },
  dailyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  audioPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.yellow,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popXs,
  },
  audioPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  dailyScript: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  dailyRomaji: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
    marginTop: 2,
  },
  dailyMeaning: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    marginTop: 6,
  },
  phoneticTag: {
    alignSelf: 'flex-start',
    backgroundColor: T.mintSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginTop: 10,
  },
  phoneticTagText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.3,
  },
  seeAllPill: {
    backgroundColor: T.yellowSoft,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  seeAllText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  toolTile: {
    flex: 1,
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  toolTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 12,
  },
  toolCaption: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  scenesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  sceneCard: {
    width: '48.2%',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 9,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  sceneImageFrame: {
    width: '100%',
    height: 100,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  sceneImage: {
    width: '100%',
    height: '100%',
  },
  sceneBody: {
    paddingTop: 9,
    paddingHorizontal: 3,
    paddingBottom: 3,
  },
  sceneTagPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 5,
  },
  sceneTagText: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.6,
  },
  sceneTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    lineHeight: 18,
  },
});
