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
    if (h < 12) return 'Good Morning ☀️';
    if (h < 17) return 'Good Afternoon ✨';
    return 'Good Evening 🌙';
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
      tag: 'FOOD & DINING',
      title: 'Menus, water & ordering',
      image: DINING_CARD_IMG,
      bg: T.yellowSoft,
      tagBg: T.yellow,
    },
    {
      category: 'airport',
      tag: 'AIRPORT & TRANSIT',
      title: 'Gates, subway & taxis',
      image: TRANSIT_CARD_IMG,
      bg: T.mintSoft,
      tagBg: T.mint,
    },
    {
      category: 'shops',
      tag: 'SHOPS & PAYING',
      title: 'Prices & tax-free cards',
      image: SHOPPING_CARD_IMG,
      bg: T.pinkSoft,
      tagBg: T.pink,
    },
    {
      category: 'hotel',
      tag: 'HOTEL & STAY',
      title: 'Check-in & luggage hold',
      image: HOTEL_CARD_IMG,
      bg: T.violetSoft,
      tagBg: T.violet,
      lightTagText: true,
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
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.greetingSub}>{getGreeting()}</Text>
              <Text style={styles.greetingName} numberOfLines={1}>
                {name || username || 'Traveler'}
              </Text>
            </View>
            <View style={styles.destinationBadge}>
              <View style={styles.pinDot}>
                <MapPin size={13} color={T.slate} strokeWidth={2.5} />
              </View>
              <Text style={styles.destinationBadgeText}>
                {trip?.destination || 'Tokyo, Japan'}
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <GeoDecorator variant="hero" />

            <View style={styles.heroContent}>
              <View style={styles.heroTopRow}>
                <StickerBadge
                  label="FLIGHT COUNTDOWN"
                  bg={T.yellow}
                  tilt={-1.5}
                  icon={<Plane size={11} color={T.slate} strokeWidth={2.6} />}
                />
                <View style={styles.datePill}>
                  <Calendar size={12} color={T.slate} strokeWidth={2.4} />
                  <Text style={styles.departureDateText}>
                    {trip?.departureDate || '2026-08-25'}
                  </Text>
                </View>
              </View>

              <View style={styles.countdownRow}>
                <View style={styles.countdownStickerBox}>
                  <Text style={styles.countdownNumber}>{daysRemaining}</Text>
                </View>
                <View style={styles.countdownLabelBox}>
                  <Text style={styles.countdownDaysText}>DAYS TO TAKEOFF</Text>
                  <Text style={styles.countdownTargetText}>
                    Next stop: {trip?.destination || 'Tokyo, Japan'}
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
                <View style={styles.heroCtaArrow}>
                  <ArrowRight size={14} color={T.slate} strokeWidth={2.8} />
                </View>
              </AnimatedPressable>
            </View>
          </View>

          <View style={styles.dailyPhraseCard}>
            <View style={styles.dailyTopStrip} />

            <View style={styles.dailyHeaderRow}>
              <StickerBadge
                label="PHRASE OF THE DAY"
                bg={T.pink}
                tilt={-1.5}
                icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
              />
              <TouchableOpacity
                style={[
                  styles.audioPillBtn,
                  isPlayingDailyAudio && styles.audioPillBtnActive,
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
              <Text style={styles.dailyEnglishLabel}>ENGLISH MEANING</Text>
              <Text style={styles.dailyEnglishText}>{dailyPhrase.english}</Text>
            </View>

            <View style={styles.phoneticPill}>
              <Text style={styles.dailyPhonetic}>🗣️ {dailyPhrase.pronunciation}</Text>
            </View>
          </View>

          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Travel Utilities</Text>
            <View style={[styles.miniGeoDot, { backgroundColor: T.violet }]} />
          </View>
          <Text style={styles.sectionSubtitle}>
            Quick-access voice translator, camera OCR & dialogues
          </Text>

          <View style={styles.toolGrid}>
            <AnimatedPressable
              style={[styles.toolCard, { backgroundColor: T.violetSoft }]}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/practice' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.violet }]}>
                <Languages size={19} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Translate</Text>
              <Text style={styles.toolSub}>Instant speech & text</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={[styles.toolCard, { backgroundColor: T.yellowSoft }]}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/practice' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.yellow }]}>
                <Camera size={19} color={T.slate} strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Sign Scan</Text>
              <Text style={styles.toolSub}>Camera menu OCR</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={[styles.toolCard, { backgroundColor: T.mintSoft }]}
              onPress={() => {
                HapticsManager.light();
                router.push('/(tabs)/simulate' as any);
              }}
            >
              <View style={[styles.toolIconBox, { backgroundColor: T.mint }]}>
                <MessageSquare size={19} color={T.slate} strokeWidth={2.4} />
              </View>
              <Text style={styles.toolTitle}>Roleplay</Text>
              <Text style={styles.toolSub}>Live travel chats</Text>
            </AnimatedPressable>
          </View>

          <View style={[styles.sectionTitleRow, { marginTop: 6 }]}>
            <Text style={styles.sectionTitle}>Key Travel Situations</Text>
            <View style={[styles.miniGeoDiamond, { backgroundColor: T.pink }]} />
          </View>
          <Text style={styles.sectionSubtitle}>
            Situations and survival packs tailored for your trip
          </Text>

          <View style={styles.scenesGrid}>
            {situations.map((s) => (
              <AnimatedPressable
                key={s.category}
                style={[styles.sceneCard, { backgroundColor: s.bg }]}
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
                  <View style={[styles.sceneSticker, { backgroundColor: s.tagBg }]}>
                    <Text
                      style={[
                        styles.sceneCategory,
                        s.lightTagText && { color: '#FFFFFF' },
                      ]}
                    >
                      {s.tag}
                    </Text>
                  </View>
                </View>
                <View style={styles.sceneFooter}>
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
    backgroundColor: T.cream,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 14 : 22,
    paddingBottom: 118,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  greetingSub: {
    fontSize: 11.5,
    color: T.slateMuted,
    fontFamily: 'Outfit_800ExtraBold',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  greetingName: {
    fontSize: 26,
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
    letterSpacing: -0.5,
    marginTop: 1,
  },
  destinationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popSm,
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
  destinationBadgeText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  heroCard: {
    backgroundColor: T.violet,
    borderRadius: 26,
    marginBottom: 20,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popLg,
  },
  heroContent: {
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popSm,
  },
  departureDateText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  countdownStickerBox: {
    backgroundColor: T.yellow,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 16,
    paddingVertical: 8,
    transform: [{ rotate: '-2deg' }],
    ...TravelTheme.shadows.popMd,
  },
  countdownNumber: {
    fontSize: 40,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    lineHeight: 44,
  },
  countdownLabelBox: {
    flex: 1,
  },
  countdownDaysText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  countdownTargetText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.violetSoft,
    marginTop: 2,
  },
  heroCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  heroCtaText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  heroCtaArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyPhraseCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 18,
    paddingTop: 22,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 22,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popMd,
  },
  dailyTopStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: T.pink,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  dailyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  audioPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popSm,
  },
  audioPillBtnActive: {
    backgroundColor: T.violet,
  },
  audioPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  audioPillTextActive: {
    color: '#FFFFFF',
  },
  dailyJapaneseText: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 10,
    lineHeight: 24,
  },
  dailyEnglishBox: {
    backgroundColor: T.yellowSoft,
    borderRadius: 16,
    padding: 11,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 10,
  },
  dailyEnglishBoxActive: {
    backgroundColor: T.violetSoft,
  },
  dailyEnglishLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  dailyEnglishText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  phoneticPill: {
    alignSelf: 'flex-start',
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  dailyPhonetic: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  miniGeoDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  miniGeoDiamond: {
    width: 10,
    height: 10,
    borderRadius: 2,
    borderWidth: 1.5,
    borderColor: T.slate,
    transform: [{ rotate: '45deg' }],
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sectionSubtitle: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginBottom: 14,
  },
  toolGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  toolCard: {
    flex: 1,
    borderRadius: 22,
    padding: 12,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popMd,
  },
  toolIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...TravelTheme.shadows.popSm,
  },
  toolTitle: {
    fontSize: 13,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'center',
  },
  toolSub: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 2,
  },
  scenesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  sceneCard: {
    width: '48%',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
    padding: 8,
    ...TravelTheme.shadows.popMd,
  },
  sceneThumbWrap: {
    height: 88,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: T.slate,
    position: 'relative',
  },
  sceneImage: {
    width: '100%',
    height: '100%',
  },
  sceneSticker: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  sceneCategory: {
    fontSize: 8.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.6,
  },
  sceneFooter: {
    paddingTop: 8,
    paddingHorizontal: 4,
    paddingBottom: 2,
  },
  sceneTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    lineHeight: 16,
  },
});
