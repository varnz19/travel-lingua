import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Ear,
  Flame,
  Gauge,
  Layers,
  Mic,
  Puzzle,
  RotateCcw,
  Search,
  Target,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
} from 'lucide-react-native';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import {
  splitPhraseDisplay,
  survivalService,
  TravelCategory,
  TravelPhrase,
} from '../../services/survivalService';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import {
  GeoDecorator,
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../components/GeometricShapes';
import {
  PhrasePracticeModal,
  PracticeDrillMode,
  PracticeSessionResult,
} from '../../components/PhrasePracticeModal';
import { HapticsManager } from '../../utils/HapticsManager';
import { ttsService } from '../../services/ttsService';
import { sttService } from '../../services/sttService';
import { scorePronunciationAccuracy } from '../../services/pronunciationScorer';
import { getApiBaseUrl } from '../../services/apiConfig';

const T = TravelTheme.colors;

export default function LearnScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const {
    trip,
    xp = 0,
    streak = 0,
    practicedPhrases = {},
    dailyGoals = [],
    downloadedPacks = [],
    toggleDownloadPack,
    recordPracticeResult,
    completeLesson,
  } = useContext(ProfileContext);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    params.category || null
  );
  const [activeTab, setActiveTab] = useState<'categories' | 'practice' | 'packs'>(
    'categories'
  );
  const [savedCompleted, setSavedCompleted] = useState<string[]>([]);
  const [expandedPhraseIds, setExpandedPhraseIds] = useState<string[]>([]);
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [categoriesList, setCategoriesList] = useState<TravelCategory[]>(
    survivalService.getCategories()
  );
  const [refreshing, setRefreshing] = useState(false);

  const [drillVisible, setDrillVisible] = useState(false);
  const [drillTitle, setDrillTitle] = useState('Daily Practice');
  const [drillMode, setDrillMode] = useState<PracticeDrillMode>('mixed');
  const [drillPhrases, setDrillPhrases] = useState<TravelPhrase[]>([]);
  const [drillCategoryKey, setDrillCategoryKey] = useState<string>('basics');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const allPhrases = useMemo(() => survivalService.getAllPhrases(), []);

  const masteredIdSet = useMemo(() => {
    const ids = new Set<string>(savedCompleted);
    Object.entries(practicedPhrases || {}).forEach(([pid, info]: [string, any]) => {
      if ((info?.lastScore || 0) >= 75) {
        ids.add(pid);
      }
    });
    return ids;
  }, [savedCompleted, practicedPhrases]);

  const dailyPhraseGoal = useMemo(() => {
    const found = (dailyGoals || []).find((g: any) => g.type === 'phrases');
    return {
      current: found?.current ?? Math.min(5, masteredIdSet.size),
      target: found?.target ?? 5,
    };
  }, [dailyGoals, masteredIdSet.size]);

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
  const [speechRate, setSpeechRate] = useState<number>(0.88);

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
    ? survivalService.getCategoryById(selectedCategory) ||
      categories.find((c) => c.id === selectedCategory)
    : undefined;

  const categoryPhrases: TravelPhrase[] = selectedCategory
    ? survivalService.getPhrasesByCategory(selectedCategory)
    : [];

  const recommendedUnit = useMemo(() => {
    for (const cat of categories) {
      const list = survivalService.getPhrasesByCategory(cat.id);
      const done = list.filter((p) => masteredIdSet.has(p.id)).length;
      if (done < list.length) {
        return { cat, done, total: list.length, phrases: list };
      }
    }
    const first = categories[0];
    const list = first ? survivalService.getPhrasesByCategory(first.id) : allPhrases;
    return { cat: first, done: list.length, total: list.length, phrases: list };
  }, [categories, masteredIdSet, allPhrases]);

  useEffect(() => {
    if (isRecording) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 450,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 450,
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
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const launchDrillSession = (options: {
    title: string;
    mode: PracticeDrillMode;
    phrases: TravelPhrase[];
    categoryKey?: string;
  }) => {
    HapticsManager.medium();
    ttsService.stop();
    setPlayingPhraseId(null);
    setDrillTitle(options.title);
    setDrillMode(options.mode);
    setDrillPhrases(options.phrases.length > 0 ? options.phrases : allPhrases.slice(0, 8));
    setDrillCategoryKey(options.categoryKey || 'mixed');
    setDrillVisible(true);
  };

  const handleLaunchRecommended = () => {
    if (recommendedUnit?.cat) {
      launchDrillSession({
        title: recommendedUnit.cat.label,
        mode: 'mixed',
        phrases: recommendedUnit.phrases,
        categoryKey: recommendedUnit.cat.id,
      });
    }
  };

  const handleDrillComplete = (res: PracticeSessionResult) => {
    if (res.masteredPhraseIds.length > 0) {
      setSavedCompleted((prev) =>
        Array.from(new Set([...prev, ...res.masteredPhraseIds]))
      );
    }
    if (typeof completeLesson === 'function') {
      completeLesson(drillCategoryKey, res.xpEarned, res.masteredPhraseIds);
    }
  };

  const handleOpenCategory = (catId: string) => {
    HapticsManager.light();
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

  const handleToggleSound = async (phrase: TravelPhrase, customRate?: number) => {
    if (playingPhraseId === phrase.id && !customRate) {
      HapticsManager.light();
      await ttsService.stop();
      setPlayingPhraseId(null);
      return;
    }

    HapticsManager.light();
    setPlayingPhraseId(phrase.id);
    const disp = splitPhraseDisplay(phrase.text);

    await ttsService.speak(disp.japanese, {
      language: 'ja',
      rate: customRate ?? speechRate,
      onStart: () => setPlayingPhraseId(phrase.id),
      onDone: () => setPlayingPhraseId(null),
      onStopped: () => setPlayingPhraseId(null),
      onError: () => setPlayingPhraseId(null),
    });
  };

  const toggleSpeechSpeed = () => {
    HapticsManager.light();
    setSpeechRate((prev) => (prev === 0.88 ? 1.0 : prev === 1.0 ? 0.7 : 0.88));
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

  const toggleBreakdown = (id: string) => {
    HapticsManager.light();
    setExpandedPhraseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartDownloadPack = (packId: string) => {
    if (downloadingPackId) return;
    HapticsManager.medium();
    setDownloadingPackId(packId);
    setTimeout(() => {
      toggleDownloadPack(packId);
      setDownloadingPackId(null);
      HapticsManager.success();
    }, 1000);
  };

  const openPronunciationPractice = (phrase: TravelPhrase) => {
    HapticsManager.light();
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
        recordPracticeResult(
          practicePhrase.id,
          result.score,
          target,
          result.accuracyRating
        );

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
        setPracticeFeedback('No speech detected. Check microphone access and try again.');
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
      duration: 700,
      useNativeDriver: false,
    }).start(() => {
      scoreAnim.removeListener(listenerId);
    });
  };

  const playReferenceAudio = () => {
    if (!practicePhrase) return;
    HapticsManager.light();
    const disp = splitPhraseDisplay(practicePhrase.text);
    ttsService.speak(disp.japanese, {
      language: 'ja',
      rate: speechRate,
    });
  };

  const weakSpotPhrases = useMemo(() => {
    const weak = allPhrases.filter((p) => {
      const rec = (practicedPhrases || {})[p.id];
      return !rec || (rec.lastScore || 0) < 85;
    });
    return weak.length > 0 ? weak : survivalService.getPhrasesByCategory('basics');
  }, [allPhrases, practicedPhrases]);

  const practiceModules = [
    {
      id: 'smart_mix',
      title: 'Daily Mixed Round',
      desc: '6 varied exercises combining listening, word tiles, and quick recall.',
      badge: '2 MIN',
      tagBg: T.yellow,
      icon: <Zap size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: handleLaunchRecommended,
    },
    {
      id: 'phrase_builder',
      title: 'Phrase Builder',
      desc: 'Snap together Japanese sentence chunks tile-by-tile.',
      badge: 'TILES',
      tagBg: T.mint,
      icon: <Puzzle size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: () =>
        launchDrillSession({
          title: 'Phrase Builder',
          mode: 'builder',
          phrases: allPhrases.filter((p) => (p.chunks?.length || 0) >= 2),
          categoryKey: 'builder',
        }),
    },
    {
      id: 'listening_ear',
      title: 'Listening Ear',
      desc: 'Train comprehension with normal and slow-speed spoken Japanese.',
      badge: 'AUDIO',
      tagBg: T.pink,
      icon: <Ear size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: () =>
        launchDrillSession({
          title: 'Listening Ear',
          mode: 'listening',
          phrases: allPhrases,
          categoryKey: 'listening',
        }),
    },
    {
      id: 'match_pairs',
      title: 'Match Pairs',
      desc: 'Connect Japanese expressions to English meanings on a 4x2 grid.',
      badge: 'PAIRS',
      tagBg: T.violetSoft,
      icon: <Layers size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: () =>
        launchDrillSession({
          title: 'Match Pairs',
          mode: 'match',
          phrases: allPhrases,
          categoryKey: 'match',
        }),
    },
    {
      id: 'speaking_round',
      title: 'Speak Out Loud',
      desc: 'Say essential basic expressions aloud with live speech scoring.',
      badge: 'VOICE',
      tagBg: T.yellow,
      icon: <Mic size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: () =>
        launchDrillSession({
          title: 'Speak Out Loud',
          mode: 'speaking',
          phrases: survivalService.getPhrasesByCategory('basics'),
          categoryKey: 'speaking',
        }),
    },
    {
      id: 'weak_spots',
      title: 'Unmastered Review',
      desc: `${weakSpotPhrases.length} phrases queued for targeted reinforcement.`,
      badge: 'REVIEW',
      tagBg: T.mint,
      icon: <Target size={20} color={T.slate} strokeWidth={2.5} />,
      onStart: () =>
        launchDrillSession({
          title: 'Unmastered Review',
          mode: 'mixed',
          phrases: weakSpotPhrases,
          categoryKey: 'weak_spots',
        }),
    },
  ];

  const goalPct = Math.min(
    100,
    Math.round((dailyPhraseGoal.current / Math.max(1, dailyPhraseGoal.target)) * 100)
  );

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
          {/* ── Top Header ── */}
          {!selectedCategory ? (
            <View style={styles.header}>
              <View>
                <Text style={styles.headerTitle}>Learn</Text>
                <Text style={styles.headerSub}>
                  Japanese for {trip?.destination || 'Tokyo'}
                </Text>
              </View>
              <View style={styles.statsBar}>
                <View style={[styles.statPill, { backgroundColor: T.yellow }]}>
                  <Flame size={13} color={T.slate} strokeWidth={2.6} />
                  <Text style={styles.statPillText}>{streak}</Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: T.violetSoft }]}>
                  <Zap size={13} color={T.slate} strokeWidth={2.6} />
                  <Text style={styles.statPillText}>{xp} XP</Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.detailHeader}>
              <TouchableOpacity style={styles.backBtn} onPress={handleBackToCategories}>
                <ArrowLeft size={15} color={T.slate} strokeWidth={2.6} />
                <Text style={styles.backBtnText}>All Units</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.speedPill} onPress={toggleSpeechSpeed}>
                <Gauge size={13} color={T.slate} strokeWidth={2.4} />
                <Text style={styles.speedPillText}>{speechRate}x</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── Playful Geometric Violet Hero Lesson Poster ── */}
          {!selectedCategory && recommendedUnit?.cat && (
            <View style={styles.heroPoster}>
              <GeoDecorator variant="learn" />

              <View style={styles.heroTopRow}>
                <StickerBadge
                  label={`UP NEXT · ${recommendedUnit.cat.levelTag || 'UNIT 1'}`}
                  bg={T.yellow}
                  tilt={-1.5}
                />
                <View style={styles.goalMiniPill}>
                  <Text style={styles.goalMiniText}>
                    Goal {dailyPhraseGoal.current}/{dailyPhraseGoal.target}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroTitle}>{recommendedUnit.cat.label}</Text>
              <Text style={styles.heroDesc} numberOfLines={2}>
                {recommendedUnit.cat.description}
              </Text>

              <View style={styles.heroProgressTrack}>
                <View
                  style={[
                    styles.heroProgressFill,
                    { width: `${Math.max(10, goalPct)}%` },
                  ]}
                />
              </View>

              <View style={styles.heroActions}>
                <AnimatedPressable
                  style={styles.heroYellowCta}
                  onPress={handleLaunchRecommended}
                >
                  <Text style={styles.heroYellowCtaText}>Start Lesson</Text>
                  <View style={styles.ctaArrowDot}>
                    <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>

                <AnimatedPressable
                  style={styles.heroWhiteBtn}
                  onPress={() => handleOpenCategory(recommendedUnit.cat.id)}
                >
                  <Text style={styles.heroWhiteBtnText}>Phrases</Text>
                </AnimatedPressable>
              </View>
            </View>
          )}

          {/* ── Chunky Pill Segmented Control ── */}
          {!selectedCategory && (
            <View style={styles.segmentedTrack}>
              {(
                [
                  { key: 'categories', label: 'Curriculum', bg: T.yellow },
                  { key: 'practice', label: 'Practice Lab', bg: T.mint },
                  { key: 'packs', label: 'Offline', bg: T.pink },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      styles.segmentItem,
                      active && [styles.segmentItemActive, { backgroundColor: tab.bg }],
                    ]}
                    onPress={() => {
                      HapticsManager.light();
                      setActiveTab(tab.key);
                    }}
                  >
                    <Text
                      style={[styles.segmentLabel, active && styles.segmentLabelActive]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* ── Search Pill on Curriculum ── */}
          {!selectedCategory && activeTab === 'categories' && (
            <View style={styles.searchBox}>
              <View style={styles.searchDot}>
                <Search size={14} color={T.slate} strokeWidth={2.5} />
              </View>
              <TextInput
                style={styles.searchInput}
                placeholder="Search phrases (please, water, train)..."
                placeholderTextColor={T.slateMuted}
                value={searchQuery}
                onChangeText={handleSearchChange}
              />
              {isSearching && <ActivityIndicator size="small" color={T.violet} />}
              {searchQuery.length > 0 && !isSearching && (
                <TouchableOpacity onPress={() => handleSearchChange('')}>
                  <X size={16} color={T.slate} strokeWidth={2.5} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* ── Search Results ── */}
          {!selectedCategory &&
            activeTab === 'categories' &&
            searchQuery.trim().length > 0 && (
              <View style={{ gap: 11, marginBottom: 20 }}>
                <StickerBadge
                  label={`${searchResults.length} PHRASE MATCHES`}
                  bg={T.mint}
                />
                {searchResults.map((item, idx) => (
                  <View key={item.id || idx} style={styles.cleanPhraseRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.rowCategoryTag}>
                        {(item.category || 'phrase').toUpperCase()}
                      </Text>
                      <Text style={styles.rowJapanese}>{item.japanese}</Text>
                      <Text style={styles.rowEnglish}>{item.english}</Text>
                      <Text style={styles.rowPhonetic}>{item.pronunciation}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.yellowAudioCircle}
                      onPress={() => {
                        HapticsManager.light();
                        ttsService.speak(item.audio_text || item.japanese, {
                          language: 'ja',
                          rate: speechRate,
                        });
                      }}
                    >
                      <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

          {/* ── Curriculum Units ── */}
          {!selectedCategory &&
            activeTab === 'categories' &&
            searchQuery.trim().length === 0 && (
              <View style={styles.unitsList}>
                <View style={styles.listHeaderRow}>
                  <Text style={styles.sectionHeading}>Learning Path</Text>
                  <Text style={styles.masteredSummary}>
                    {masteredIdSet.size}/{allPhrases.length} mastered
                  </Text>
                </View>

                {categories.map((cat, idx) => {
                  const isPackDownloaded = downloadedPacks.includes(cat.packId);
                  const phrasesInCat = survivalService.getPhrasesByCategory(cat.id);
                  const totalInCat = phrasesInCat.length || cat.phraseCount || 5;
                  const masteredInCat = phrasesInCat.filter((p) =>
                    masteredIdSet.has(p.id)
                  ).length;
                  const masteryPct = Math.min(
                    100,
                    Math.round((masteredInCat / Math.max(1, totalInCat)) * 100)
                  );

                  return (
                    <View key={cat.id} style={styles.unitCard}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        style={styles.unitMainRow}
                        onPress={() => handleOpenCategory(cat.id)}
                      >
                        <GeometricBadgeTile index={idx} size={50}>
                          <Text style={styles.unitEmoji}>{cat.icon}</Text>
                        </GeometricBadgeTile>

                        <View style={styles.unitTextCol}>
                          <View style={styles.unitMetaTop}>
                            <View
                              style={[
                                styles.unitStepBadge,
                                idx === 0 && { backgroundColor: T.yellow },
                              ]}
                            >
                              <Text style={styles.unitStepLabel}>
                                {idx === 0 ? 'FOUNDATION' : `UNIT ${idx}`}
                              </Text>
                            </View>
                            {isPackDownloaded && (
                              <View style={styles.offlineMiniTag}>
                                <WifiOff size={10} color={T.slate} strokeWidth={2.5} />
                              </View>
                            )}
                          </View>
                          <Text style={styles.unitTitle}>{cat.label}</Text>
                          <Text style={styles.unitDesc} numberOfLines={1}>
                            {cat.description}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <View style={styles.unitBottomBar}>
                        <View style={styles.unitProgressCol}>
                          <View style={styles.unitBarTrack}>
                            <View
                              style={[
                                styles.unitBarFill,
                                { width: `${masteryPct}%` },
                              ]}
                            />
                          </View>
                          <Text style={styles.unitCountLabel}>
                            {masteredInCat}/{totalInCat} phrases
                          </Text>
                        </View>

                        <View style={styles.unitActionsGroup}>
                          <TouchableOpacity
                            style={styles.studyPillBtn}
                            onPress={() => handleOpenCategory(cat.id)}
                          >
                            <Text style={styles.studyPillText}>Study</Text>
                          </TouchableOpacity>

                          <AnimatedPressable
                            style={styles.practicePillBtn}
                            onPress={() =>
                              launchDrillSession({
                                title: cat.label,
                                mode: 'mixed',
                                phrases: phrasesInCat,
                                categoryKey: cat.id,
                              })
                            }
                          >
                            <Text style={styles.practicePillText}>Practice</Text>
                          </AnimatedPressable>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

          {/* ── Practice Lab Tab ── */}
          {!selectedCategory && activeTab === 'practice' && (
            <View style={{ gap: 12 }}>
              <Text style={styles.sectionHeading}>Interactive Drills</Text>

              {practiceModules.map((m, idx) => (
                <AnimatedPressable
                  key={m.id}
                  style={styles.moduleCard}
                  onPress={m.onStart}
                >
                  <GeometricBadgeTile index={idx} size={48}>
                    {m.icon}
                  </GeometricBadgeTile>
                  <View style={{ flex: 1, paddingHorizontal: 13 }}>
                    <View style={styles.moduleTitleRow}>
                      <Text style={styles.moduleTitle}>{m.title}</Text>
                      <View style={[styles.moduleTag, { backgroundColor: m.tagBg }]}>
                        <Text style={styles.moduleTagText}>{m.badge}</Text>
                      </View>
                    </View>
                    <Text style={styles.moduleDesc}>{m.desc}</Text>
                  </View>
                  <View style={styles.goCircleDark}>
                    <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>
              ))}
            </View>
          )}

          {/* ── Unit Detail View ── */}
          {selectedCategory && activeCategoryObj && (
            <View>
              <View style={styles.unitDetailHero}>
                <GeoDecorator variant="card" />
                <View style={styles.unitDetailTop}>
                  <GeometricBadgeTile index={0} size={52}>
                    <Text style={{ fontSize: 24 }}>{activeCategoryObj.icon}</Text>
                  </GeometricBadgeTile>
                  <View style={{ flex: 1, paddingLeft: 13, paddingRight: 36 }}>
                    <Text style={styles.unitDetailTitle}>
                      {activeCategoryObj.label}
                    </Text>
                    <Text style={styles.unitDetailSub}>
                      {activeCategoryObj.description}
                    </Text>
                  </View>
                </View>

                <AnimatedPressable
                  style={styles.startUnitDrillBtn}
                  onPress={() =>
                    launchDrillSession({
                      title: activeCategoryObj.label,
                      mode: 'mixed',
                      phrases: categoryPhrases,
                      categoryKey: activeCategoryObj.id,
                    })
                  }
                >
                  <Zap size={16} color={T.slate} strokeWidth={2.6} />
                  <Text style={styles.startUnitDrillText}>
                    Practice Unit ({categoryPhrases.length} Phrases)
                  </Text>
                </AnimatedPressable>

                <View style={styles.drillChipsRow}>
                  <TouchableOpacity
                    style={styles.drillModeChip}
                    onPress={() =>
                      launchDrillSession({
                        title: `${activeCategoryObj.label} · Builder`,
                        mode: 'builder',
                        phrases: categoryPhrases,
                        categoryKey: activeCategoryObj.id,
                      })
                    }
                  >
                    <Puzzle size={13} color={T.slate} strokeWidth={2.4} />
                    <Text style={styles.drillModeChipText}>Builder</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.drillModeChip}
                    onPress={() =>
                      launchDrillSession({
                        title: `${activeCategoryObj.label} · Listening`,
                        mode: 'listening',
                        phrases: categoryPhrases,
                        categoryKey: activeCategoryObj.id,
                      })
                    }
                  >
                    <Ear size={13} color={T.slate} strokeWidth={2.4} />
                    <Text style={styles.drillModeChipText}>Listening</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.drillModeChip}
                    onPress={() =>
                      launchDrillSession({
                        title: `${activeCategoryObj.label} · Match`,
                        mode: 'match',
                        phrases: categoryPhrases,
                        categoryKey: activeCategoryObj.id,
                      })
                    }
                  >
                    <Layers size={13} color={T.slate} strokeWidth={2.4} />
                    <Text style={styles.drillModeChipText}>Match</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.drillModeChip,
                      downloadedPacks.includes(activeCategoryObj.packId) && {
                        backgroundColor: T.mint,
                      },
                    ]}
                    onPress={() => handleStartDownloadPack(activeCategoryObj.packId)}
                    disabled={downloadingPackId === activeCategoryObj.packId}
                  >
                    {downloadedPacks.includes(activeCategoryObj.packId) ? (
                      <>
                        <Check size={13} color={T.slate} strokeWidth={2.8} />
                        <Text style={styles.drillModeChipText}>Saved</Text>
                      </>
                    ) : (
                      <>
                        <Download size={13} color={T.slate} strokeWidth={2.4} />
                        <Text style={styles.drillModeChipText}>
                          {downloadingPackId === activeCategoryObj.packId
                            ? '...'
                            : 'Offline'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ gap: 12 }}>
                {categoryPhrases.map((phrase) => {
                  const isChecked = masteredIdSet.has(phrase.id);
                  const isPlaying = playingPhraseId === phrase.id;
                  const isExpanded = expandedPhraseIds.includes(phrase.id);
                  const disp = splitPhraseDisplay(phrase.text);
                  const hasDetails = Boolean(
                    (phrase.chunks && phrase.chunks.length > 0) || phrase.tip
                  );

                  return (
                    <View
                      key={phrase.id}
                      style={[
                        styles.phraseItemCard,
                        isPlaying && { backgroundColor: T.yellowSoft },
                      ]}
                    >
                      <View style={styles.phraseItemMain}>
                        <TouchableOpacity
                          style={styles.masterCheckHit}
                          onPress={() => togglePhraseCheck(phrase.id)}
                        >
                          <View
                            style={[
                              styles.masterCheckCircle,
                              isChecked && styles.masterCheckCircleDone,
                            ]}
                          >
                            {isChecked && (
                              <Check size={13} color={T.slate} strokeWidth={3} />
                            )}
                          </View>
                        </TouchableOpacity>

                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.phraseScriptText}>{disp.japanese}</Text>
                          {disp.romaji !== disp.japanese && (
                            <Text style={styles.phraseRomajiText}>{disp.romaji}</Text>
                          )}
                          <Text style={styles.phraseTranslationText}>
                            {phrase.translation}
                          </Text>
                          <Text style={styles.phrasePhoneticText}>
                            {phrase.pronunciation}
                          </Text>
                        </View>

                        <View style={styles.phraseControlsCol}>
                          <TouchableOpacity
                            style={[
                              styles.yellowAudioCircle,
                              isPlaying && { backgroundColor: T.violet },
                            ]}
                            onPress={() => handleToggleSound(phrase)}
                          >
                            {isPlaying ? (
                              <VolumeX size={15} color="#FFFFFF" strokeWidth={2.5} />
                            ) : (
                              <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                            )}
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.slowCircleBtn}
                            onPress={() => handleToggleSound(phrase, 0.62)}
                          >
                            <Text style={styles.slowMicroText}>0.6x</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.pinkMicCircle}
                            onPress={() => openPronunciationPractice(phrase)}
                          >
                            <Mic size={14} color={T.slate} strokeWidth={2.5} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {hasDetails && (
                        <View style={styles.breakdownFooter}>
                          <TouchableOpacity
                            style={styles.breakdownHeaderBtn}
                            onPress={() => toggleBreakdown(phrase.id)}
                          >
                            <Text style={styles.breakdownHeaderText}>
                              {isExpanded ? 'Hide breakdown' : 'Word breakdown & tip'}
                            </Text>
                            {isExpanded ? (
                              <ChevronUp size={14} color={T.slate} strokeWidth={2.5} />
                            ) : (
                              <ChevronDown size={14} color={T.slate} strokeWidth={2.5} />
                            )}
                          </TouchableOpacity>

                          {isExpanded && (
                            <View style={styles.breakdownContent}>
                              {phrase.chunks && phrase.chunks.length > 0 && (
                                <View style={styles.chunksWrap}>
                                  {phrase.chunks.map((chunk, cIdx) => (
                                    <TouchableOpacity
                                      key={`${phrase.id}_c_${cIdx}`}
                                      style={styles.chunkCard}
                                      onPress={() => {
                                        HapticsManager.light();
                                        ttsService.speak(chunk.script, {
                                          language: 'ja',
                                          rate: 0.85,
                                        });
                                      }}
                                    >
                                      <Text style={styles.chunkScriptText}>
                                        {chunk.script}
                                      </Text>
                                      <Text style={styles.chunkRomajiText}>
                                        {chunk.romaji}
                                      </Text>
                                      <Text style={styles.chunkMeaningText}>
                                        {chunk.meaning}
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                </View>
                              )}
                              {phrase.tip ? (
                                <View style={styles.tipPillBox}>
                                  <Text style={styles.usageTipText}>{phrase.tip}</Text>
                                </View>
                              ) : null}
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── Offline Audio Packs Tab ── */}
          {!selectedCategory && activeTab === 'packs' && (
            <View style={{ gap: 11 }}>
              <Text style={styles.sectionHeading}>Offline Voice Packs</Text>
              {packs.map((pack, idx) => {
                const isDownloaded = downloadedPacks.includes(pack.id);
                const isDownloading = downloadingPackId === pack.id;

                return (
                  <View key={pack.id} style={styles.packRowCard}>
                    <GeometricBadgeTile index={idx} size={46}>
                      <Text style={{ fontSize: 20 }}>{pack.icon}</Text>
                    </GeometricBadgeTile>
                    <View style={{ flex: 1, paddingHorizontal: 13 }}>
                      <Text style={styles.unitTitle}>{pack.title}</Text>
                      <Text style={styles.unitDesc} numberOfLines={1}>
                        {pack.phraseCount} phrases · {pack.sizeBytes}
                      </Text>
                    </View>

                    {isDownloaded ? (
                      <TouchableOpacity
                        style={styles.savedPackPill}
                        onPress={() => toggleDownloadPack(pack.id)}
                      >
                        <CheckCircle2 size={13} color={T.slate} strokeWidth={2.6} />
                        <Text style={styles.savedPackText}>Cached</Text>
                      </TouchableOpacity>
                    ) : (
                      <AnimatedPressable
                        style={styles.practicePillBtn}
                        onPress={() => handleStartDownloadPack(pack.id)}
                        disabled={isDownloading}
                      >
                        <Text style={styles.practicePillText}>
                          {isDownloading ? 'Saving...' : 'Download'}
                        </Text>
                      </AnimatedPressable>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        <PhrasePracticeModal
          visible={drillVisible}
          title={drillTitle}
          mode={drillMode}
          phrases={drillPhrases}
          onClose={() => setDrillVisible(false)}
          onComplete={handleDrillComplete}
        />

        {/* ── Single-Phrase Pronunciation Sheet ── */}
        <Modal
          visible={practicePhrase !== null}
          animationType="slide"
          transparent
          onRequestClose={closePronunciationPractice}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <StickerBadge label="SPEAK CHECK" bg={T.pink} tilt={-1} />
                <TouchableOpacity
                  onPress={closePronunciationPractice}
                  style={styles.sheetCloseBtn}
                >
                  <X size={17} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              {practicePhrase && (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.sheetPhraseBox}>
                    <Text style={styles.sheetJapanese}>
                      {splitPhraseDisplay(practicePhrase.text).japanese}
                    </Text>
                    <Text style={styles.sheetRomaji}>
                      {splitPhraseDisplay(practicePhrase.text).romaji}
                    </Text>
                    <Text style={styles.sheetPhonetic}>
                      {practicePhrase.pronunciation}
                    </Text>
                    <Text style={styles.sheetMeaning}>
                      {practicePhrase.translation}
                    </Text>

                    <TouchableOpacity
                      style={styles.sheetListenBtn}
                      onPress={playReferenceAudio}
                    >
                      <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                      <Text style={styles.sheetListenText}>Listen to Native Voice</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.sheetMicSection}>
                    <Animated.View
                      style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}
                    >
                      <TouchableOpacity
                        style={[
                          styles.sheetMicBtn,
                          isRecording && { backgroundColor: T.pink },
                        ]}
                        onPress={startPronounceRecording}
                        disabled={isRecording || analyzingAudio}
                      >
                        {analyzingAudio ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <Mic size={28} color="#FFFFFF" strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                    </Animated.View>
                    <Text style={styles.sheetMicCaption}>
                      {isRecording
                        ? 'Listening...'
                        : analyzingAudio
                        ? 'Scoring pronunciation...'
                        : 'Tap microphone and speak'}
                    </Text>
                  </View>

                  {practiceScore !== null && (
                    <View style={styles.sheetScoreCard}>
                      <View
                        style={[
                          styles.sheetScoreBadge,
                          {
                            backgroundColor:
                              displayScore >= 80
                                ? T.mint
                                : displayScore >= 60
                                ? T.yellow
                                : T.coral,
                          },
                        ]}
                      >
                        <Text style={styles.sheetScoreNum}>{displayScore}%</Text>
                      </View>
                      <View style={{ flex: 1, paddingLeft: 13 }}>
                        <Text style={styles.sheetScoreHeading}>
                          {displayScore >= 85
                            ? 'Natural & clear'
                            : displayScore >= 70
                            ? 'Good clarity'
                            : 'Try matching the rhythm'}
                        </Text>
                        {practiceFeedback ? (
                          <Text style={styles.sheetScoreSub}>{practiceFeedback}</Text>
                        ) : null}
                        {lastSpokenText ? (
                          <Text style={styles.sheetHeardText}>
                            Heard: "{lastSpokenText}"
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  )}

                  <View style={styles.sheetFooter}>
                    {practiceScore !== null && (
                      <TouchableOpacity
                        style={styles.sheetSecondaryBtn}
                        onPress={startPronounceRecording}
                      >
                        <RotateCcw size={15} color={T.slate} strokeWidth={2.5} />
                        <Text style={styles.sheetSecondaryText}>Retry</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.sheetPrimaryBtn, { flex: 1 }]}
                      onPress={closePronunciationPractice}
                    >
                      <Text style={styles.sheetPrimaryText}>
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
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 30,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.6,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 4,
    ...TravelTheme.shadows.popXs,
  },
  statPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  heroPoster: {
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
    marginBottom: 12,
  },
  goalMiniPill: {
    backgroundColor: T.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
  },
  goalMiniText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  heroTitle: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    paddingRight: 56,
  },
  heroDesc: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#EDE9FE',
    marginTop: 4,
    lineHeight: 18,
    paddingRight: 36,
  },
  heroProgressTrack: {
    height: 11,
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    overflow: 'hidden',
    marginTop: 14,
    marginBottom: 16,
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: T.mint,
    borderRadius: 999,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  heroYellowCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  heroYellowCtaText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  ctaArrowDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWhiteBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.button,
  },
  heroWhiteBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  segmentedTrack: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 999,
    padding: 4,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popSm,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  segmentItemActive: {
    borderColor: T.slate,
  },
  segmentLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateMuted,
  },
  segmentLabelActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 10,
    height: 46,
    gap: 9,
    marginBottom: 18,
    ...TravelTheme.shadows.popSm,
  },
  searchDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.yellow,
    borderWidth: 1.8,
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
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  sectionHeading: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.3,
  },
  masteredSummary: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  unitsList: {
    gap: 13,
  },
  unitCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  unitMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unitEmoji: {
    fontSize: 22,
  },
  unitTextCol: {
    flex: 1,
    paddingLeft: 13,
  },
  unitMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 3,
  },
  unitStepBadge: {
    backgroundColor: T.violetSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  unitStepLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.6,
  },
  offlineMiniTag: {
    backgroundColor: T.mint,
    padding: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  unitTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  unitDesc: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  unitBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  unitProgressCol: {
    flex: 1,
  },
  unitBarTrack: {
    height: 9,
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    overflow: 'hidden',
  },
  unitBarFill: {
    height: '100%',
    backgroundColor: T.mint,
    borderRadius: 999,
  },
  unitCountLabel: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 3,
  },
  unitActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  studyPillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
  },
  studyPillText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  practicePillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: T.violet,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  practicePillText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moduleTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  moduleTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  moduleTagText: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  moduleDesc: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
    lineHeight: 17,
  },
  goCircleDark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popXs,
  },
  backBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  speedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.yellow,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popXs,
  },
  speedPillText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  unitDetailHero: {
    backgroundColor: T.violetSoft,
    borderRadius: 24,
    padding: 18,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    position: 'relative',
    ...TravelTheme.shadows.popMd,
  },
  unitDetailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  unitDetailTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  unitDetailSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
    lineHeight: 17,
  },
  startUnitDrillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  startUnitDrillText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  drillChipsRow: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 10,
  },
  drillModeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
    gap: 4,
  },
  drillModeChipText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  phraseItemCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  phraseItemMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  masterCheckHit: {
    paddingRight: 11,
    paddingTop: 3,
  },
  masterCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
  },
  masterCheckCircleDone: {
    backgroundColor: T.mint,
  },
  phraseScriptText: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  phraseRomajiText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
    marginTop: 1,
  },
  phraseTranslationText: {
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    marginTop: 5,
  },
  phrasePhoneticText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 2,
  },
  phraseControlsCol: {
    gap: 6,
    alignItems: 'center',
  },
  yellowAudioCircle: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  slowCircleBtn: {
    width: 35,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.mintSoft,
    borderWidth: 1.8,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinkMicCircle: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: T.pinkSoft,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  slowMicroText: {
    fontSize: 10,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  breakdownFooter: {
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  breakdownHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breakdownHeaderText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
  },
  breakdownContent: {
    marginTop: 10,
    gap: 9,
  },
  chunksWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chunkCard: {
    backgroundColor: T.yellowSoft,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  chunkScriptText: {
    fontSize: 13,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  chunkRomajiText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.violetDark,
  },
  chunkMeaningText: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 1,
  },
  tipPillBox: {
    backgroundColor: T.violetSoft,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  usageTipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    lineHeight: 17,
  },
  cleanPhraseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  rowCategoryTag: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  rowJapanese: {
    fontSize: 16.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  rowEnglish: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  rowPhonetic: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 1,
  },
  packRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  savedPackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mint,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 4,
  },
  savedPackText: {
    fontSize: 11.5,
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
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetPhraseBox: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 18,
    alignItems: 'center',
    marginTop: 16,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  sheetJapanese: {
    fontSize: 24,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'center',
  },
  sheetRomaji: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
    marginTop: 3,
    textAlign: 'center',
  },
  sheetPhonetic: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 2,
  },
  sheetMeaning: {
    fontSize: 14.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    marginTop: 10,
    textAlign: 'center',
  },
  sheetListenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mint,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    marginTop: 14,
    ...TravelTheme.shadows.popXs,
  },
  sheetListenText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sheetMicSection: {
    alignItems: 'center',
    marginVertical: 24,
  },
  sheetMicBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: T.violet,
    borderWidth: 2.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popLg,
  },
  sheetMicCaption: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 12,
  },
  sheetScoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popSm,
  },
  sheetScoreBadge: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
  },
  sheetScoreNum: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sheetScoreHeading: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sheetScoreSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  sheetHeardText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.violetDark,
    marginTop: 3,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  sheetSecondaryBtn: {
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
  sheetSecondaryText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  sheetPrimaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.button,
  },
  sheetPrimaryText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
});
