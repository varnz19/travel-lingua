import React, { useContext, useState, useRef, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  RefreshControl,
  Modal,
  Animated,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { survivalService, TravelPhrase, TravelCategory } from '../../services/survivalService';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge } from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import {
  Download,
  CheckCircle2,
  Volume2,
  VolumeX,
  Mic,
  ArrowLeft,
  ChevronRight,
  WifiOff,
  X,
  Sparkles,
  RotateCcw,
  Search,
} from 'lucide-react-native';
import { ttsService } from '../../services/ttsService';
import { sttService } from '../../services/sttService';
import { scorePronunciationAccuracy } from '../../services/pronunciationScorer';
import { getApiBaseUrl } from '../../services/apiConfig';

const T = TravelTheme.colors;
const CONFETTI_TILES = [T.yellowSoft, T.pinkSoft, T.mintSoft, T.violetSoft];
const CONFETTI_ACCENTS = [T.yellow, T.pink, T.mint, T.violet];

export default function LearnScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const {
    trip,
    downloadedPacks = [],
    toggleDownloadPack,
    getDaysUntilDeparture,
    recordPracticeResult,
  } = useContext(ProfileContext);

  const daysRemaining = getDaysUntilDeparture();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(params.category || null);
  const [activeTab, setActiveTab] = useState<'categories' | 'packs'>('categories');
  const [savedCompleted, setSavedCompleted] = useState<string[]>([]);
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [categoriesList, setCategoriesList] = useState(survivalService.getCategories());
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    fetch(`${getApiBaseUrl()}/api/v1/phrases/search?q=${encodeURIComponent(text.trim())}`)
      .then((res) => res.json())
      .then((data) => {
        setIsSearching(false);
        if (data && data.results) {
          setSearchResults(data.results);
        }
      })
      .catch(() => {
        setIsSearching(false);
      });
  };

  useEffect(() => {
    if (params.category) {
      setSelectedCategory(params.category);
    }
  }, [params.category]);

  useEffect(() => {
    survivalService.fetchCategoriesFromBackend().then((cats) => {
      if (cats && cats.length > 0) setCategoriesList(cats);
    });
  }, []);

  const [playingPhraseId, setPlayingPhraseId] = useState<string | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(0.85);

  const [practicePhrase, setPracticePhrase] = useState<TravelPhrase | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [analyzingAudio, setAnalyzingAudio] = useState(false);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');
  const [displayScore, setDisplayScore] = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;

  const categories = categoriesList;
  const packs = survivalService.getPacks();

  const activeCategoryObj: TravelCategory | undefined = selectedCategory
    ? survivalService.getCategoryById(selectedCategory)
    : undefined;

  const categoryPhrases: TravelPhrase[] = selectedCategory
    ? survivalService.getPhrasesByCategory(selectedCategory)
    : [];

  useEffect(() => {
    if (isRecording) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.14,
            duration: 420,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 420,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
      return () => pulseLoop.stop();
    }
  }, [isRecording, pulseAnim]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    HapticsManager.light();
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const handleOpenCategory = (catId: string) => {
    HapticsManager.medium();
    setSelectedCategory(catId);
  };

  const handleBackToCategories = () => {
    HapticsManager.light();
    ttsService.stop();
    setPlayingPhraseId(null);
    setSelectedCategory(null);
    try {
      router.setParams({ category: '' });
    } catch (_e) {}
  };

  const handleToggleSound = async (phrase: TravelPhrase) => {
    if (playingPhraseId === phrase.id) {
      HapticsManager.light();
      await ttsService.stop();
      setPlayingPhraseId(null);
      return;
    }

    HapticsManager.medium();
    setPlayingPhraseId(phrase.id);

    await ttsService.speak(phrase.text, {
      language: 'ja',
      rate: speechRate,
      onStart: () => setPlayingPhraseId(phrase.id),
      onDone: () => setPlayingPhraseId(null),
      onStopped: () => setPlayingPhraseId(null),
      onError: () => setPlayingPhraseId(null),
    });
  };

  const toggleSpeechSpeed = () => {
    HapticsManager.light();
    setSpeechRate((prev) => (prev === 0.85 ? 1.0 : prev === 1.0 ? 0.7 : 0.85));
  };

  const togglePhraseCheck = (id: string) => {
    if (savedCompleted.includes(id)) {
      HapticsManager.light();
      setSavedCompleted(savedCompleted.filter((item) => item !== id));
    } else {
      HapticsManager.success();
      setSavedCompleted([...savedCompleted, id]);
    }
  };

  const handleStartDownloadPack = (packId: string) => {
    if (downloadingPackId) return;
    HapticsManager.medium();
    setDownloadingPackId(packId);
    setTimeout(() => {
      toggleDownloadPack(packId);
      setDownloadingPackId(null);
      HapticsManager.success();
    }, 1200);
  };

  const openPronunciationPractice = (phrase: TravelPhrase) => {
    HapticsManager.medium();
    ttsService.stop();
    setPlayingPhraseId(null);
    setPracticePhrase(phrase);
    setIsRecording(false);
    setAnalyzingAudio(false);
    setPracticeScore(null);
    setDisplayScore(0);
  };

  const closePronunciationPractice = () => {
    HapticsManager.light();
    ttsService.stop();
    sttService.stopListening();
    setPracticePhrase(null);
    setIsRecording(false);
    setAnalyzingAudio(false);
  };

  const startPronounceRecording = async () => {
    if (!practicePhrase) return;
    HapticsManager.medium();
    setIsRecording(true);
    setAnalyzingAudio(false);
    setPracticeScore(null);
    setPracticeFeedback('');
    setLastSpokenText('');

    await sttService.startListening({
      language: 'ja',
      onFinalResult: (spokenText) => {
        setIsRecording(false);
        setAnalyzingAudio(true);

        const target = practicePhrase.text || '';
        const result = scorePronunciationAccuracy(spokenText, target, 'ja');

        setAnalyzingAudio(false);
        setPracticeScore(result.score);
        setPracticeFeedback(result.feedback);
        setLastSpokenText(result.spokenText);
        animateScoreReveal(result.score);
        recordPracticeResult(practicePhrase.id, result.score, target, result.accuracyRating);

        if (result.score >= 80 && !savedCompleted.includes(practicePhrase.id)) {
          setSavedCompleted((prev) => [...prev, practicePhrase.id]);
        }
        if (result.score >= 70) {
          HapticsManager.success();
        } else {
          HapticsManager.light();
        }
      },
      onError: () => {
        setIsRecording(false);
        setAnalyzingAudio(false);
        setPracticeScore(0);
        setPracticeFeedback('No speech detected. Please speak clearly into the microphone.');
        setLastSpokenText('');
        animateScoreReveal(0);
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });
  };

  const animateScoreReveal = (targetScore: number) => {
    scoreAnim.setValue(0);
    const listenerId = scoreAnim.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });

    Animated.timing(scoreAnim, {
      toValue: targetScore,
      duration: 800,
      useNativeDriver: false,
    }).start(() => {
      scoreAnim.removeListener(listenerId);
    });
  };

  const playReferenceAudio = () => {
    if (!practicePhrase) return;
    HapticsManager.light();
    ttsService.speak(practicePhrase.text, {
      language: 'ja',
      rate: speechRate,
    });
  };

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
          {!selectedCategory ? (
            <View style={styles.header}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <StickerBadge label="SURVIVAL PHRASEBOOK" bg={T.mint} tilt={-1.5} />
                <Text style={styles.headerTitle}>Learn Phrases</Text>
                <Text style={styles.headerSub}>
                  Essential situations for {trip?.destination || 'Japan'}
                </Text>
              </View>
              <View style={styles.daysBadge}>
                <Text style={styles.daysBadgeNum}>{daysRemaining}d</Text>
                <Text style={styles.daysBadgeLabel}>TO FLIGHT</Text>
              </View>
            </View>
          ) : (
            <View style={styles.detailHeader}>
              <TouchableOpacity style={styles.backBtn} onPress={handleBackToCategories}>
                <ArrowLeft size={16} color={T.slate} strokeWidth={2.6} />
                <Text style={styles.backBtnText}>All Categories</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.speedToggleBtn} onPress={toggleSpeechSpeed}>
                <Text style={styles.speedToggleText}>Speed: {speechRate}x</Text>
              </TouchableOpacity>
            </View>
          )}

          {!selectedCategory && (
            <View style={styles.segmentContainer}>
              <TouchableOpacity
                style={[styles.segmentBtn, activeTab === 'categories' && styles.segmentBtnActive]}
                onPress={() => {
                  HapticsManager.light();
                  setActiveTab('categories');
                }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    activeTab === 'categories' && styles.segmentTextActive,
                  ]}
                >
                  Situations ({categories.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, activeTab === 'packs' && styles.segmentBtnActive]}
                onPress={() => {
                  HapticsManager.light();
                  setActiveTab('packs');
                }}
              >
                <Text
                  style={[
                    styles.segmentText,
                    activeTab === 'packs' && styles.segmentTextActive,
                  ]}
                >
                  Offline Packs ({packs.length})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {!selectedCategory && activeTab === 'categories' && (
            <View style={styles.searchBarWrapper}>
              <View style={styles.searchBarBox}>
                <View style={styles.searchIconDot}>
                  <Search size={14} color={T.slate} strokeWidth={2.5} />
                </View>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search concepts (wash hands, bill, taxi)..."
                  placeholderTextColor={T.slateMuted}
                  value={searchQuery}
                  onChangeText={handleSearchChange}
                />
                {isSearching && <ActivityIndicator size="small" color={T.violet} />}
                {searchQuery.length > 0 && !isSearching && (
                  <TouchableOpacity
                    style={styles.clearSearchBtn}
                    onPress={() => handleSearchChange('')}
                  >
                    <X size={13} color={T.slate} strokeWidth={2.5} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {!selectedCategory &&
            activeTab === 'categories' &&
            searchQuery.trim().length > 0 && (
              <View style={styles.searchResultsContainer}>
                <StickerBadge
                  label={`EMBEDDING MATCHES (${searchResults.length})`}
                  bg={T.pink}
                  tilt={-1}
                  icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
                />

                {searchResults.map((item, idx) => (
                  <View key={item.id || idx} style={styles.searchResultCard}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.matchScoreRow}>
                        <View
                          style={[
                            styles.matchCategoryPill,
                            { backgroundColor: CONFETTI_ACCENTS[idx % 4] },
                          ]}
                        >
                          <Text
                            style={[
                              styles.matchCategoryBadge,
                              idx % 4 === 3 && { color: '#FFFFFF' },
                            ]}
                          >
                            {(item.category || 'phrase').toUpperCase()}
                          </Text>
                        </View>
                        {item.similarity_score !== undefined && (
                          <Text style={styles.matchScoreText}>
                            {Math.round(item.similarity_score * 100)}% match
                          </Text>
                        )}
                      </View>
                      <Text style={styles.searchResultJapanese}>{item.japanese}</Text>
                      <Text style={styles.searchResultEnglish}>{item.english}</Text>
                      <Text style={styles.searchResultPhonetic}>🗣️ {item.pronunciation}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.searchAudioBtn}
                      onPress={() => {
                        HapticsManager.light();
                        ttsService.speak(item.audio_text || item.japanese, {
                          language: 'ja',
                          rate: speechRate,
                        });
                      }}
                    >
                      <Volume2 size={17} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

          {!selectedCategory &&
            activeTab === 'categories' &&
            searchQuery.trim().length === 0 && (
              <View style={styles.categoriesList}>
                {categories.map((cat, idx) => {
                  const isPackDownloaded = downloadedPacks.includes(cat.packId);
                  const phrasesInCat = survivalService.getPhrasesByCategory(cat.id);
                  const masteredInCat = phrasesInCat.filter((p) =>
                    savedCompleted.includes(p.id)
                  ).length;
                  const tileBg = CONFETTI_TILES[idx % CONFETTI_TILES.length];
                  const arrowBg = CONFETTI_ACCENTS[idx % CONFETTI_ACCENTS.length];

                  return (
                    <AnimatedPressable
                      key={cat.id}
                      style={styles.cleanCategoryRow}
                      onPress={() => handleOpenCategory(cat.id)}
                    >
                      <View style={[styles.catIconCircle, { backgroundColor: tileBg }]}>
                        <Text style={styles.catIconEmoji}>{cat.icon}</Text>
                      </View>

                      <View style={styles.catTextContainer}>
                        <View style={styles.catRowHeader}>
                          <Text style={styles.catTitleText}>{cat.label}</Text>
                          {isPackDownloaded && (
                            <View style={styles.cachedDot}>
                              <WifiOff size={10} color={T.slate} strokeWidth={2.5} />
                            </View>
                          )}
                        </View>
                        <Text style={styles.catSubtitleText}>{cat.description}</Text>
                        <View style={styles.catMetaPill}>
                          <Text style={styles.catMetaText}>
                            {cat.phraseCount} phrases • {masteredInCat}/{cat.phraseCount} mastered
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.catArrowCircle, { backgroundColor: arrowBg }]}>
                        <ChevronRight
                          size={16}
                          color={idx % 4 === 3 ? '#FFFFFF' : T.slate}
                          strokeWidth={2.8}
                        />
                      </View>
                    </AnimatedPressable>
                  );
                })}
              </View>
            )}

          {selectedCategory && activeCategoryObj && (
            <View>
              <View style={styles.catHeroCard}>
                <View style={styles.catHeroIconCircle}>
                  <Text style={styles.catHeroIconText}>{activeCategoryObj.icon}</Text>
                </View>
                <View style={{ flex: 1, paddingLeft: 14 }}>
                  <Text style={styles.catHeroTitle}>{activeCategoryObj.label}</Text>
                  <Text style={styles.catHeroSub}>{activeCategoryObj.description}</Text>
                </View>
              </View>

              <View style={styles.packStatusRow}>
                {downloadedPacks.includes(activeCategoryObj.packId) ? (
                  <View style={styles.packCachedRow}>
                    <CheckCircle2 size={15} color={T.slate} strokeWidth={2.6} />
                    <Text style={styles.packCachedLabel}>
                      Audio Cached for Offline Abroad Use
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.packDownloadBtn}
                    onPress={() => handleStartDownloadPack(activeCategoryObj.packId)}
                    disabled={downloadingPackId === activeCategoryObj.packId}
                  >
                    <Download size={14} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.packDownloadBtnLabel}>
                      {downloadingPackId === activeCategoryObj.packId
                        ? 'Caching Audio...'
                        : 'Download Category Audio Pack'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={{ marginBottom: 10 }}>
                <StickerBadge
                  label={`PHRASES (${categoryPhrases.length})`}
                  bg={T.yellow}
                  tilt={-1}
                />
              </View>

              <View style={{ gap: 12 }}>
                {categoryPhrases.map((phrase) => {
                  const isChecked = savedCompleted.includes(phrase.id);
                  const isPlaying = playingPhraseId === phrase.id;

                  return (
                    <View
                      key={phrase.id}
                      style={[
                        styles.phraseCard,
                        isChecked && styles.phraseCardChecked,
                        isPlaying && styles.phraseCardActive,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.checkButton}
                        onPress={() => togglePhraseCheck(phrase.id)}
                      >
                        <View style={[styles.checkBox, isChecked && styles.checkBoxActive]}>
                          {isChecked && (
                            <CheckCircle2 size={15} color={T.slate} strokeWidth={2.8} />
                          )}
                        </View>
                      </TouchableOpacity>

                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text
                          style={[styles.phraseJapanese, isChecked && styles.phraseDoneText]}
                        >
                          {phrase.text}
                        </Text>

                        <View style={[styles.englishBox, isPlaying && styles.englishBoxActive]}>
                          <Text style={styles.englishBoxLabel}>ENGLISH MEANING</Text>
                          <Text style={styles.phraseEnglish}>{phrase.translation}</Text>
                        </View>

                        <Text style={styles.phraseRomaji}>🗣️ {phrase.pronunciation}</Text>
                      </View>

                      <View style={styles.actionColumn}>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.actionBtnSound, isPlaying && styles.actionBtnPlaying]}
                          onPress={() => handleToggleSound(phrase)}
                        >
                          {isPlaying ? (
                            <VolumeX size={15} color="#FFFFFF" strokeWidth={2.5} />
                          ) : (
                            <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                          )}
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: T.pinkSoft }]}
                          onPress={() => openPronunciationPractice(phrase)}
                        >
                          <Mic size={15} color={T.slate} strokeWidth={2.5} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {!selectedCategory && activeTab === 'packs' && (
            <View>
              <View style={styles.offlineInfoBanner}>
                <Text style={styles.offlineHelperText}>
                  ✈️ Download pre-rendered native voice packs to practice pronunciation on
                  airplanes or overseas without Wi-Fi.
                </Text>
              </View>

              <View style={{ gap: 12 }}>
                {packs.map((pack, idx) => {
                  const isDownloaded = downloadedPacks.includes(pack.id);
                  const isDownloading = downloadingPackId === pack.id;

                  return (
                    <View key={pack.id} style={styles.packCard}>
                      <View style={styles.packHeaderRow}>
                        <View
                          style={[
                            styles.packEmojiBox,
                            { backgroundColor: CONFETTI_TILES[idx % 4] },
                          ]}
                        >
                          <Text style={styles.packIconEmoji}>{pack.icon}</Text>
                        </View>
                        <View style={{ flex: 1, paddingHorizontal: 12 }}>
                          <Text style={styles.packCardTitle}>{pack.title}</Text>
                          <Text style={styles.packCardSub}>{pack.description}</Text>
                          <Text style={styles.packMetaText}>
                            {pack.phraseCount} phrases • {pack.sizeBytes}
                          </Text>
                        </View>

                        {isDownloaded ? (
                          <View style={styles.downloadedPill}>
                            <CheckCircle2 size={13} color={T.slate} strokeWidth={2.6} />
                            <Text style={styles.downloadedPillText}>Cached</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.downloadPackBtn}
                            onPress={() => handleStartDownloadPack(pack.id)}
                            disabled={isDownloading}
                          >
                            <Download size={13} color="#FFFFFF" strokeWidth={2.6} />
                            <Text style={styles.downloadPackBtnText}>
                              {isDownloading ? 'Caching...' : 'Download'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </ScrollView>

        <Modal
          visible={practicePhrase !== null}
          animationType="slide"
          transparent
          onRequestClose={closePronunciationPractice}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <StickerBadge
                  label="PRONUNCIATION TRAINER"
                  bg={T.pink}
                  tilt={-1.5}
                  icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
                />
                <TouchableOpacity
                  onPress={closePronunciationPractice}
                  style={styles.modalCloseIcon}
                >
                  <X size={18} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              {practicePhrase && (
                <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                  <View style={styles.practicePhraseCard}>
                    <Text style={styles.practicePhraseJapanese}>
                      {practicePhrase.text}
                    </Text>

                    <View style={styles.practiceEnglishBox}>
                      <Text style={styles.practiceEnglishLabel}>ENGLISH MEANING</Text>
                      <Text style={styles.practiceEnglishText}>
                        {practicePhrase.translation}
                      </Text>
                    </View>

                    <Text style={styles.practicePhonetics}>
                      🗣️ {practicePhrase.pronunciation}
                    </Text>

                    <TouchableOpacity
                      style={styles.referenceAudioBtn}
                      onPress={playReferenceAudio}
                    >
                      <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
                      <Text style={styles.referenceAudioText}>
                        Listen to Native Pronunciation
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.recorderCenter}>
                    <Animated.View
                      style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.bigMicButton,
                          isRecording && styles.bigMicButtonRecording,
                          analyzingAudio && styles.bigMicButtonAnalyzing,
                        ]}
                        onPress={startPronounceRecording}
                        disabled={isRecording || analyzingAudio}
                      >
                        {analyzingAudio ? (
                          <ActivityIndicator color="#FFFFFF" size="large" />
                        ) : (
                          <Mic size={36} color="#FFFFFF" strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                    </Animated.View>

                    <Text style={styles.recordStatusTitle}>
                      {isRecording
                        ? 'Listening... Speak clearly into mic'
                        : analyzingAudio
                        ? 'Analyzing cadence & pitch...'
                        : practiceScore !== null
                        ? 'Pronunciation Evaluated!'
                        : 'Tap Microphone to Speak'}
                    </Text>
                    <Text style={styles.recordStatusSub}>
                      {isRecording
                        ? 'Say the Japanese phrase out loud'
                        : analyzingAudio
                        ? 'Matching against native phonetic model'
                        : practiceScore !== null
                        ? 'Logged to your Travel Readiness breakdown'
                        : 'Say the phrase in Japanese and test your accuracy'}
                    </Text>
                  </View>

                  {practiceScore !== null && (
                    <View style={styles.scoreFeedbackBox}>
                      <View
                        style={[
                          styles.scoreCircle,
                          {
                            backgroundColor:
                              displayScore >= 85
                                ? T.mint
                                : displayScore >= 65
                                ? T.yellow
                                : T.coral,
                          },
                        ]}
                      >
                        <Text style={styles.scoreNumText}>{displayScore}%</Text>
                        <Text style={styles.scoreSubText}>ACCURACY</Text>
                      </View>

                      <View style={{ flex: 1, paddingLeft: 14 }}>
                        <Text style={styles.scoreFeedbackTitle}>
                          {displayScore >= 90
                            ? '🌟 Excellent! Native-level clarity.'
                            : displayScore >= 75
                            ? '👍 Good attempt! Clear pronunciation.'
                            : displayScore >= 50
                            ? '⚠️ Partially understood. Practice cadence.'
                            : '❌ Try Again. Listen to audio first.'}
                        </Text>
                        {practiceFeedback ? (
                          <Text style={styles.scoreFeedbackDetail}>{practiceFeedback}</Text>
                        ) : null}
                        {lastSpokenText ? (
                          <Text
                            style={[
                              styles.scoreFeedbackDetail,
                              { marginTop: 4, fontFamily: 'PlusJakartaSans_700Bold', color: T.violetDark },
                            ]}
                          >
                            Heard: "{lastSpokenText}"
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  )}

                  <View style={styles.practiceFooterRow}>
                    {practiceScore !== null && (
                      <TouchableOpacity
                        style={styles.retryBtn}
                        onPress={startPronounceRecording}
                      >
                        <RotateCcw size={15} color={T.slate} strokeWidth={2.5} />
                        <Text style={styles.retryBtnText}>Try Again</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[styles.doneBtn, practiceScore === null && { flex: 1 }]}
                      onPress={closePronunciationPractice}
                    >
                      <Text style={styles.doneBtnText}>
                        {practiceScore !== null ? 'Done' : 'Cancel'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.5,
    marginTop: 6,
  },
  headerSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  daysBadge: {
    backgroundColor: T.yellow,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    transform: [{ rotate: '2deg' }],
    ...TravelTheme.shadows.popMd,
  },
  daysBadgeNum: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  daysBadgeLabel: {
    fontSize: 8.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.6,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popSm,
  },
  backBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  speedToggleBtn: {
    backgroundColor: T.yellow,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  speedToggleText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 999,
    padding: 4,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popSm,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 999,
  },
  segmentBtnActive: {
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
  },
  segmentText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  segmentTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  categoriesList: {
    gap: 12,
  },
  cleanCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  catIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconEmoji: {
    fontSize: 23,
  },
  catTextContainer: {
    flex: 1,
    paddingHorizontal: 12,
  },
  catRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catTitleText: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  cachedDot: {
    backgroundColor: T.mint,
    padding: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  catSubtitleText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
    lineHeight: 16,
  },
  catMetaPill: {
    alignSelf: 'flex-start',
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 5,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  catMetaText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
  },
  catArrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violetSoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 12,
    ...TravelTheme.shadows.popMd,
  },
  catHeroIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  catHeroIconText: {
    fontSize: 24,
  },
  catHeroTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  catHeroSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
    lineHeight: 16,
  },
  packStatusRow: {
    marginBottom: 16,
  },
  packDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  packDownloadBtnLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  packCachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.mint,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popSm,
  },
  packCachedLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  phraseCard: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'flex-start',
    ...TravelTheme.shadows.popMd,
  },
  phraseCardChecked: {
    backgroundColor: T.mintSoft,
  },
  phraseCardActive: {
    backgroundColor: T.yellowSoft,
  },
  checkButton: {
    paddingRight: 10,
    paddingTop: 2,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.cream,
  },
  checkBoxActive: {
    backgroundColor: T.mint,
  },
  phraseJapanese: {
    fontSize: 16.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 6,
  },
  phraseDoneText: {
    textDecorationLine: 'line-through',
    color: T.slateSubtle,
  },
  englishBox: {
    backgroundColor: T.cream,
    borderRadius: 14,
    padding: 9,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 6,
  },
  englishBoxActive: {
    backgroundColor: T.white,
  },
  englishBoxLabel: {
    fontSize: 8.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  phraseEnglish: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    lineHeight: 18,
  },
  phraseRomaji: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  actionColumn: {
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  actionBtnSound: {
    backgroundColor: T.yellow,
  },
  actionBtnPlaying: {
    backgroundColor: T.violet,
  },
  offlineInfoBanner: {
    backgroundColor: T.yellowSoft,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 12,
    marginBottom: 14,
  },
  offlineHelperText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    lineHeight: 18,
  },
  packCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  packHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packEmojiBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packIconEmoji: {
    fontSize: 22,
  },
  packCardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  packCardSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  packMetaText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateMuted,
    marginTop: 3,
  },
  downloadPackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popSm,
  },
  downloadPackBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  downloadedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 4,
  },
  downloadedPillText: {
    fontSize: 11,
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  modalCloseIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practicePhraseCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 18,
    borderWidth: 2,
    borderColor: T.slate,
    marginTop: 6,
    ...TravelTheme.shadows.popMd,
  },
  practicePhraseJapanese: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'center',
    marginBottom: 10,
  },
  practiceEnglishBox: {
    backgroundColor: T.yellowSoft,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 10,
  },
  practiceEnglishLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    letterSpacing: 0.7,
    textAlign: 'center',
    marginBottom: 2,
  },
  practiceEnglishText: {
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    textAlign: 'center',
  },
  practicePhonetics: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    textAlign: 'center',
    marginBottom: 12,
  },
  referenceAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.mint,
    paddingVertical: 10,
    borderRadius: 999,
    gap: 6,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  referenceAudioText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  recorderCenter: {
    alignItems: 'center',
    marginVertical: 22,
  },
  bigMicButton: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: T.violet,
    borderWidth: 2.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popLg,
  },
  bigMicButtonRecording: {
    backgroundColor: T.pink,
  },
  bigMicButtonAnalyzing: {
    backgroundColor: T.slate,
  },
  recordStatusTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 14,
  },
  recordStatusSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 3,
    textAlign: 'center',
  },
  scoreFeedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popMd,
  },
  scoreCircle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
  },
  scoreNumText: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreSubText: {
    fontSize: 8.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreFeedbackTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreFeedbackDetail: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  practiceFooterRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    marginBottom: 12,
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  retryBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  doneBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.button,
  },
  doneBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  searchBarWrapper: {
    marginBottom: 18,
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 10,
    height: 48,
    gap: 8,
    ...TravelTheme.shadows.popSm,
  },
  searchIconDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.violetSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  clearSearchBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.slateSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultsContainer: {
    marginBottom: 20,
    gap: 12,
  },
  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  matchScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  matchCategoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  matchCategoryBadge: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  matchScoreText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.mintDark,
  },
  searchResultJapanese: {
    fontSize: 16.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 2,
  },
  searchResultEnglish: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginBottom: 2,
  },
  searchResultPhonetic: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
  searchAudioBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    ...TravelTheme.shadows.popSm,
  },
});
