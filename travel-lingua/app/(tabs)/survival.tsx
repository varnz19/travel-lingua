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
            toValue: 1.12,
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
          {/* ── Top Header ─────────────────────────────────── */}
          {!selectedCategory ? (
            <View style={styles.header}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.headerTitle}>Phrasebook</Text>
                <Text style={styles.headerSub}>
                  Essential situations for {trip?.destination || 'Japan'}
                </Text>
              </View>
              <View style={styles.daysBadge}>
                <Text style={styles.daysBadgeNum}>{daysRemaining}d</Text>
                <Text style={styles.daysBadgeLabel}>LEFT</Text>
              </View>
            </View>
          ) : (
            <View style={styles.detailHeader}>
              <TouchableOpacity style={styles.backBtn} onPress={handleBackToCategories}>
                <ArrowLeft size={16} color={T.slate} strokeWidth={2.5} />
                <Text style={styles.backBtnText}>Categories</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.speedToggleBtn} onPress={toggleSpeechSpeed}>
                <Text style={styles.speedToggleText}>{speechRate}x</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Segment Pill Tabs ──────────────────────────── */}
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

          {/* ── Semantic Search Pill Bar ───────────────────── */}
          {!selectedCategory && activeTab === 'categories' && (
            <View style={styles.searchBarWrapper}>
              <View style={styles.searchBarBox}>
                <Search size={16} color={T.slateMuted} strokeWidth={2.3} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search phrases (wash hands, bill, taxi)..."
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
                    <X size={13} color={T.slate} strokeWidth={2.4} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* ── Semantic Search Results ────────────────────── */}
          {!selectedCategory &&
            activeTab === 'categories' &&
            searchQuery.trim().length > 0 && (
              <View style={styles.searchResultsContainer}>
                <StickerBadge
                  label={`MATCHES (${searchResults.length})`}
                  bg={T.violetSoft}
                  icon={<Sparkles size={11} color={T.slate} strokeWidth={2.4} />}
                />

                {searchResults.map((item, idx) => (
                  <View key={item.id || idx} style={styles.searchResultCard}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.matchScoreRow}>
                        <View
                          style={[
                            styles.matchCategoryPill,
                            { backgroundColor: CONFETTI_TILES[idx % 4] },
                          ]}
                        >
                          <Text style={styles.matchCategoryBadge}>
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
                      <Volume2 size={16} color={T.slate} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

          {/* ── VIEW 1: CATEGORIES LIST ────────────────────── */}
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
                              <WifiOff size={10} color={T.slate} strokeWidth={2.4} />
                            </View>
                          )}
                        </View>
                        <Text style={styles.catSubtitleText} numberOfLines={1}>
                          {cat.description}
                        </Text>
                        <Text style={styles.catMetaText}>
                          {cat.phraseCount} phrases • {masteredInCat}/{cat.phraseCount} mastered
                        </Text>
                      </View>

                      <ChevronRight size={18} color={T.slateMuted} strokeWidth={2.3} />
                    </AnimatedPressable>
                  );
                })}
              </View>
            )}

          {/* ── VIEW 2: CATEGORY DETAIL PHRASE LIST ────────── */}
          {selectedCategory && activeCategoryObj && (
            <View>
              <View style={styles.catHeroCard}>
                <View style={styles.catHeroIconCircle}>
                  <Text style={styles.catHeroIconText}>{activeCategoryObj.icon}</Text>
                </View>
                <View style={{ flex: 1, paddingLeft: 12 }}>
                  <Text style={styles.catHeroTitle}>{activeCategoryObj.label}</Text>
                  <Text style={styles.catHeroSub}>{activeCategoryObj.description}</Text>
                </View>
              </View>

              <View style={styles.packStatusRow}>
                {downloadedPacks.includes(activeCategoryObj.packId) ? (
                  <View style={styles.packCachedRow}>
                    <CheckCircle2 size={15} color={T.mintDark} strokeWidth={2.5} />
                    <Text style={styles.packCachedLabel}>
                      Cached for Offline Use
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.packDownloadBtn}
                    onPress={() => handleStartDownloadPack(activeCategoryObj.packId)}
                    disabled={downloadingPackId === activeCategoryObj.packId}
                  >
                    <Download size={14} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={styles.packDownloadBtnLabel}>
                      {downloadingPackId === activeCategoryObj.packId
                        ? 'Caching Audio...'
                        : 'Download Offline Audio Pack'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.listCountLabel}>
                PHRASES ({categoryPhrases.length})
              </Text>

              <View style={{ gap: 10 }}>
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
                            <CheckCircle2 size={14} color={T.slate} strokeWidth={2.6} />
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
                          <Text style={styles.phraseEnglish}>{phrase.translation}</Text>
                        </View>

                        <Text style={styles.phraseRomaji}>🗣️ {phrase.pronunciation}</Text>
                      </View>

                      <View style={styles.actionColumn}>
                        <TouchableOpacity
                          style={[
                            styles.actionBtn,
                            styles.actionBtnSound,
                            isPlaying && styles.actionBtnPlaying,
                          ]}
                          onPress={() => handleToggleSound(phrase)}
                        >
                          {isPlaying ? (
                            <VolumeX size={15} color="#FFFFFF" strokeWidth={2.4} />
                          ) : (
                            <Volume2 size={15} color={T.slate} strokeWidth={2.4} />
                          )}
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, { backgroundColor: T.pinkSoft }]}
                          onPress={() => openPronunciationPractice(phrase)}
                        >
                          <Mic size={15} color={T.slate} strokeWidth={2.4} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── VIEW 3: OFFLINE AUDIO PACKS ─────────────────── */}
          {!selectedCategory && activeTab === 'packs' && (
            <View>
              <View style={styles.offlineInfoBanner}>
                <Text style={styles.offlineHelperText}>
                  Download voice packs before takeoff so pronunciation audio works offline.
                </Text>
              </View>

              <View style={{ gap: 10 }}>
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
                          <Text style={styles.packCardSub} numberOfLines={1}>
                            {pack.description}
                          </Text>
                          <Text style={styles.packMetaText}>
                            {pack.phraseCount} phrases • {pack.sizeBytes}
                          </Text>
                        </View>

                        {isDownloaded ? (
                          <View style={styles.downloadedPill}>
                            <CheckCircle2 size={12} color={T.slate} strokeWidth={2.5} />
                            <Text style={styles.downloadedPillText}>Saved</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.downloadPackBtn}
                            onPress={() => handleStartDownloadPack(pack.id)}
                            disabled={isDownloading}
                          >
                            <Download size={12} color="#FFFFFF" strokeWidth={2.5} />
                            <Text style={styles.downloadPackBtnText}>
                              {isDownloading ? '...' : 'Get'}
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

        {/* ── PRONUNCIATION TRAINER BOTTOM SHEET ─────────── */}
        <Modal
          visible={practicePhrase !== null}
          animationType="slide"
          transparent
          onRequestClose={closePronunciationPractice}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.dragHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitleText}>Pronunciation Coach</Text>
                <TouchableOpacity
                  onPress={closePronunciationPractice}
                  style={styles.modalCloseIcon}
                >
                  <X size={17} color={T.slate} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              {practicePhrase && (
                <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                  <View style={styles.practicePhraseCard}>
                    <Text style={styles.practicePhraseJapanese}>
                      {practicePhrase.text}
                    </Text>
                    <Text style={styles.practiceEnglishText}>
                      {practicePhrase.translation}
                    </Text>
                    <Text style={styles.practicePhonetics}>
                      🗣️ {practicePhrase.pronunciation}
                    </Text>

                    <TouchableOpacity
                      style={styles.referenceAudioBtn}
                      onPress={playReferenceAudio}
                    >
                      <Volume2 size={15} color={T.slate} strokeWidth={2.4} />
                      <Text style={styles.referenceAudioText}>Listen to Native Audio</Text>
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
                          <Mic size={34} color="#FFFFFF" strokeWidth={2.4} />
                        )}
                      </TouchableOpacity>
                    </Animated.View>

                    <Text style={styles.recordStatusTitle}>
                      {isRecording
                        ? 'Listening...'
                        : analyzingAudio
                        ? 'Scoring pronunciation...'
                        : practiceScore !== null
                        ? 'Result Ready'
                        : 'Tap Mic to Speak'}
                    </Text>
                    <Text style={styles.recordStatusSub}>
                      {isRecording
                        ? 'Say the Japanese phrase clearly'
                        : 'Match cadence and pronunciation'}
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
                                : T.coralSoft,
                          },
                        ]}
                      >
                        <Text style={styles.scoreNumText}>{displayScore}%</Text>
                      </View>

                      <View style={{ flex: 1, paddingLeft: 12 }}>
                        <Text style={styles.scoreFeedbackTitle}>
                          {displayScore >= 90
                            ? 'Excellent clarity!'
                            : displayScore >= 75
                            ? 'Good pronunciation!'
                            : displayScore >= 50
                            ? 'Almost there — practice cadence'
                            : 'Try listening first'}
                        </Text>
                        {practiceFeedback ? (
                          <Text style={styles.scoreFeedbackDetail}>{practiceFeedback}</Text>
                        ) : null}
                        {lastSpokenText ? (
                          <Text
                            style={[
                              styles.scoreFeedbackDetail,
                              { marginTop: 3, fontFamily: 'PlusJakartaSans_700Bold', color: T.violetDark },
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
                        <RotateCcw size={15} color={T.slate} strokeWidth={2.4} />
                        <Text style={styles.retryBtnText}>Retry</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[styles.doneBtn, practiceScore === null && { flex: 1 }]}
                      onPress={closePronunciationPractice}
                    >
                      <Text style={styles.doneBtnText}>
                        {practiceScore !== null ? 'Done' : 'Close'}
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
    paddingTop: Platform.OS === 'ios' ? 10 : 18,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.4,
  },
  headerSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
  },
  daysBadge: {
    backgroundColor: T.white,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  daysBadgeNum: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
  },
  daysBadgeLabel: {
    fontSize: 8.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.6,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 5,
  },
  backBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  speedToggleBtn: {
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  speedToggleText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: T.creamWell,
    borderRadius: 999,
    padding: 3,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 999,
  },
  segmentBtnActive: {
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  segmentText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  segmentTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_700Bold',
  },
  categoriesList: {
    gap: 10,
  },
  cleanCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  catIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconEmoji: {
    fontSize: 21,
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
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  cachedDot: {
    backgroundColor: T.mintSoft,
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
  },
  catSubtitleText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 1,
  },
  catMetaText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 3,
  },

  // Category Detail Screen
  catHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 10,
    ...TravelTheme.shadows.popSm,
  },
  catHeroIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catHeroIconText: {
    fontSize: 23,
  },
  catHeroTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  catHeroSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  packStatusRow: {
    marginBottom: 14,
  },
  packDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    height: 44,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  packDownloadBtnLabel: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  packCachedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.mintSoft,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 6,
  },
  packCachedLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  listCountLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  phraseCard: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'flex-start',
    ...TravelTheme.shadows.popSm,
  },
  phraseCardChecked: {
    backgroundColor: T.cream,
    opacity: 0.8,
  },
  phraseCardActive: {
    borderColor: T.violetDark,
    backgroundColor: T.violetSoft,
  },
  checkButton: {
    paddingRight: 10,
    paddingTop: 2,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.cream,
  },
  checkBoxActive: {
    backgroundColor: T.mint,
  },
  phraseJapanese: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 5,
  },
  phraseDoneText: {
    textDecorationLine: 'line-through',
    color: T.slateMuted,
  },
  englishBox: {
    backgroundColor: T.cream,
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: T.slateLine,
    marginBottom: 5,
  },
  englishBoxActive: {
    backgroundColor: T.white,
  },
  phraseEnglish: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  phraseRomaji: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
  actionColumn: {
    gap: 8,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  actionBtnSound: {
    backgroundColor: T.yellowSoft,
  },
  actionBtnPlaying: {
    backgroundColor: T.violet,
  },
  offlineInfoBanner: {
    backgroundColor: T.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: T.slateLine,
    padding: 12,
    marginBottom: 12,
  },
  offlineHelperText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    lineHeight: 18,
  },
  packCard: {
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  packHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packEmojiBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packIconEmoji: {
    fontSize: 21,
  },
  packCardTitle: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  packCardSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 1,
  },
  packMetaText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 2,
  },
  downloadPackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 4,
  },
  downloadPackBtnText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  downloadedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mintSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 4,
  },
  downloadedPillText: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },

  // Bottom Sheet Modal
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
    paddingBottom: 24,
    paddingTop: 10,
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
  modalTitleText: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  modalCloseIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.cream,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practicePhraseCard: {
    backgroundColor: T.cream,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  practicePhraseJapanese: {
    fontSize: 20,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    textAlign: 'center',
    marginBottom: 6,
  },
  practiceEnglishText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    textAlign: 'center',
    marginBottom: 6,
  },
  practicePhonetics: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    textAlign: 'center',
    marginBottom: 12,
  },
  referenceAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
    paddingVertical: 9,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  referenceAudioText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  recorderCenter: {
    alignItems: 'center',
    marginVertical: 20,
  },
  bigMicButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: T.violet,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popMd,
  },
  bigMicButtonRecording: {
    backgroundColor: T.pink,
  },
  bigMicButtonAnalyzing: {
    backgroundColor: T.slate,
  },
  recordStatusTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 12,
  },
  recordStatusSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
  },
  scoreFeedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 14,
  },
  scoreCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  scoreNumText: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreFeedbackTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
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
    marginTop: 4,
  },
  retryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.cream,
    height: 46,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 6,
  },
  retryBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  doneBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    height: 46,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.button,
  },
  doneBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  searchBarWrapper: {
    marginBottom: 14,
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  clearSearchBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultsContainer: {
    marginBottom: 18,
    gap: 10,
  },
  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  matchScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  matchCategoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
  },
  matchCategoryBadge: {
    fontSize: 8.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  matchScoreText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.mintDark,
  },
  searchResultJapanese: {
    fontSize: 15.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  searchResultEnglish: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 1,
  },
  searchResultPhonetic: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  searchAudioBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
});
