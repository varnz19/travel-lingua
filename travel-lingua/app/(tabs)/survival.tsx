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
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Line } from 'react-native-svg';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Coffee,
  Compass,
  Download,
  Ear,
  Flame,
  Gauge,
  Layers,
  MapPin,
  MessageCircle,
  Mic,
  Plane,
  Puzzle,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Utensils,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
} from 'lucide-react-native';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import {
  CourseLanguageCode,
  resolveCourseLanguage,
  splitPhraseDisplay,
  survivalService,
  TravelCategory,
  TravelPhrase,
} from '../../services/survivalService';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { GeometricCanvas } from '../../components/GeometricShapes';
import {
  PhrasePracticeModal,
  PracticeDrillMode,
  PracticeSessionResult,
} from '../../components/PhrasePracticeModal';
import { HapticsManager } from '../../utils/HapticsManager';
import { ttsService } from '../../services/ttsService';
import { sttService } from '../../services/sttService';
import { scorePronunciationAccuracy } from '../../services/pronunciationScorer';

const T = TravelTheme.colors;

/**
 * Pure geometric vector icons for every curriculum level (zero Unicode emojis).
 */
function getUnitVectorIcon(catId: string, color: string, size: number = 20) {
  const props = { size, color, strokeWidth: 2.3 };
  switch (catId) {
    case 'basics':
      return <Compass {...props} />;
    case 'introduction':
      return <MessageCircle {...props} />;
    case 'food':
      return <Coffee {...props} />;
    case 'restaurants':
      return <Utensils {...props} />;
    case 'airport':
      return <Plane {...props} />;
    case 'shops':
      return <ShoppingBag {...props} />;
    case 'hotel':
      return <Building2 {...props} />;
    case 'directions':
      return <MapPin {...props} />;
    case 'emergency':
      return <ShieldAlert {...props} />;
    default:
      return <BookOpen {...props} />;
  }
}

/**
 * Stage groupings along the linear path so progression feels structured and purposeful.
 */
const STAGE_HEADERS: Record<number, string> = {
  0: 'STAGE 01 — CORE FOUNDATIONS',
  2: 'STAGE 02 — DINING & EVERYDAY',
  4: 'STAGE 03 — TRANSIT & ARRIVAL',
  7: 'STAGE 04 — NAVIGATION & SAFETY',
};

type DoingStage = {
  level: 0 | 1 | 2 | 3;
  label: string;
  lineColor: string;
};

function getDoingStage(done: number, total: number): DoingStage {
  if (done <= 0) {
    return { level: 0, label: 'Not started', lineColor: '#CBD5E1' };
  }
  const ratio = done / Math.max(1, total);
  if (ratio >= 1) {
    return { level: 3, label: 'Mastered', lineColor: T.mint };
  }
  if (ratio >= 0.5) {
    return { level: 2, label: 'Practicing', lineColor: T.violet };
  }
  return { level: 1, label: 'In progress', lineColor: T.yellow };
}

export default function LearnScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const {
    trip,
    xp = 0,
    streak = 0,
    learningLanguage = 'Japanese',
    practicedPhrases = {},
    downloadedPacks = [],
    toggleDownloadPack,
    recordPracticeResult,
    completeLesson,
    updateProfile,
  } = useContext(ProfileContext);

  const langCode: CourseLanguageCode = resolveCourseLanguage(learningLanguage);
  const courseLanguageLabel = langCode === 'hi' ? 'Hindi' : 'Japanese';

  // `readingCategory` opens the full phrase list for a level;
  // `focusedUnitId` expands a level inline along the progression spine.
  const [readingCategory, setReadingCategory] = useState<string | null>(
    params.category || null
  );
  const [focusedUnitId, setFocusedUnitId] = useState<string | null>(null);
  const [offlineModalVisible, setOfflineModalVisible] = useState(false);

  const [savedCompleted, setSavedCompleted] = useState<string[]>([]);
  const [expandedPhraseIds, setExpandedPhraseIds] = useState<string[]>([]);
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [categoriesList, setCategoriesList] = useState<TravelCategory[]>(
    survivalService.getCategories(langCode)
  );
  const [refreshing, setRefreshing] = useState(false);

  const [drillVisible, setDrillVisible] = useState(false);
  const [drillTitle, setDrillTitle] = useState('Practice');
  const [drillMode, setDrillMode] = useState<PracticeDrillMode>('mixed');
  const [drillPhrases, setDrillPhrases] = useState<TravelPhrase[]>([]);
  const [drillCategoryKey, setDrillCategoryKey] = useState<string>('basics');

  const allPhrases = useMemo(
    () => survivalService.getAllPhrases(langCode),
    [langCode]
  );

  const handleSwitchCourseLanguage = (targetCode: CourseLanguageCode) => {
    if (targetCode === langCode) return;
    HapticsManager.medium();
    ttsService.stop();
    setPlayingPhraseId(null);
    setFocusedUnitId(null);
    setReadingCategory(null);
    setExpandedPhraseIds([]);
    if (typeof updateProfile === 'function') {
      updateProfile({
        learningLanguage: targetCode === 'hi' ? 'Hindi' : 'Japanese',
      });
    }
  };

  const masteredIdSet = useMemo(() => {
    const ids = new Set<string>(savedCompleted);
    Object.entries(practicedPhrases || {}).forEach(([pid, info]: [string, any]) => {
      if ((info?.lastScore || 0) >= 75) {
        ids.add(pid);
      }
    });
    return ids;
  }, [savedCompleted, practicedPhrases]);

  useEffect(() => {
    if (params.category) {
      setReadingCategory(params.category);
    }
  }, [params.category]);

  useEffect(() => {
    setCategoriesList(survivalService.getCategories(langCode));
    survivalService.fetchCategoriesFromBackend(langCode).then((cats) => {
      if (cats && cats.length > 0) setCategoriesList(cats);
    });
  }, [langCode]);

  const categories = categoriesList;
  const packs = useMemo(() => survivalService.getPacks(langCode), [langCode]);

  const masteredInCourseCount = useMemo(
    () => allPhrases.filter((p) => masteredIdSet.has(p.id)).length,
    [allPhrases, masteredIdSet]
  );

  // Determine the current frontier unit (first unit not yet 100% mastered)
  const currentFrontierIndex = useMemo(() => {
    for (let i = 0; i < categories.length; i += 1) {
      const list = survivalService.getPhrasesByCategory(categories[i].id, langCode);
      const done = list.filter((p) => masteredIdSet.has(p.id)).length;
      if (done < list.length) return i;
    }
    return 0;
  }, [categories, masteredIdSet, langCode]);

  const activeSpineUnitId =
    focusedUnitId || categories[currentFrontierIndex]?.id || 'basics';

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

  const activeCategoryObj: TravelCategory | undefined = readingCategory
    ? survivalService.getCategoryById(readingCategory, langCode) ||
      categories.find((c) => c.id === readingCategory)
    : undefined;

  const categoryPhrases: TravelPhrase[] = readingCategory
    ? survivalService.getPhrasesByCategory(readingCategory, langCode)
    : [];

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
    setTimeout(() => setRefreshing(false), 500);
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
    setDrillPhrases(
      options.phrases.length > 0 ? options.phrases : allPhrases.slice(0, 8)
    );
    setDrillCategoryKey(options.categoryKey || 'mixed');
    setDrillVisible(true);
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

  const handleOpenPhraseList = (catId: string) => {
    HapticsManager.light();
    setReadingCategory(catId);
  };

  const handleBackToPath = () => {
    HapticsManager.light();
    ttsService.stop();
    setPlayingPhraseId(null);
    setReadingCategory(null);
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
      language: langCode,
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
    }, 900);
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
      language: langCode,
      onFinalResult: (spokenText) => {
        setIsRecording(false);
        setAnalyzingAudio(true);

        const target = practicePhrase.text || '';
        const result = scorePronunciationAccuracy(spokenText, target, langCode);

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
      language: langCode,
      rate: speechRate,
    });
  };

  const completedUnitsCount = useMemo(() => {
    return categories.filter((c) => {
      const list = survivalService.getPhrasesByCategory(c.id, langCode);
      return list.length > 0 && list.every((p) => masteredIdSet.has(p.id));
    }).length;
  }, [categories, masteredIdSet, langCode]);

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
          {!readingCategory ? (
            <>
              {/* ── Clean Top Header ── */}
              <View style={styles.header}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.headerTitle}>Learn</Text>
                  <Text style={styles.headerSub} numberOfLines={1}>
                    {courseLanguageLabel} · {masteredInCourseCount} of{' '}
                    {allPhrases.length} phrases
                  </Text>
                </View>

                <View style={styles.headerRight}>
                  {/* Geometric Course Language Switcher (JP / HI) */}
                  <View style={styles.langSwitchPill}>
                    {(
                      [
                        { code: 'ja', label: 'JP' },
                        { code: 'hi', label: 'HI' },
                      ] as const
                    ).map((item) => {
                      const active = langCode === item.code;
                      return (
                        <TouchableOpacity
                          key={item.code}
                          activeOpacity={0.85}
                          onPress={() => handleSwitchCourseLanguage(item.code)}
                          style={[
                            styles.langSwitchSegment,
                            active && styles.langSwitchSegmentActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.langSwitchText,
                              active && styles.langSwitchTextActive,
                            ]}
                          >
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={styles.iconPillBtn}
                    onPress={() => {
                      HapticsManager.light();
                      setOfflineModalVisible(true);
                    }}
                  >
                    <Download size={14} color={T.slate} strokeWidth={2.5} />
                  </TouchableOpacity>

                  <View style={[styles.statPill, { backgroundColor: T.yellow }]}>
                    <Flame size={13} color={T.slate} strokeWidth={2.6} />
                    <Text style={styles.statPillText}>{streak}</Text>
                  </View>

                  <View style={[styles.statPill, { backgroundColor: T.violetSoft }]}>
                    <Zap size={13} color={T.slate} strokeWidth={2.6} />
                    <Text style={styles.statPillText}>{xp}</Text>
                  </View>
                </View>
              </View>

              {/* ── Master Course Milestone Line (9 Connected Level Dots) ── */}
              <View style={styles.masterLineCard}>
                <View style={styles.masterLineLabelsRow}>
                  <Text style={styles.masterLineTitle}>
                    Level {Math.min(categories.length, currentFrontierIndex + 1)} of{' '}
                    {categories.length}
                  </Text>
                  <Text style={styles.masterLineMeta}>
                    {completedUnitsCount} completed
                  </Text>
                </View>

                <View style={styles.milestoneTrackRow}>
                  {categories.map((cat, idx) => {
                    const list = survivalService.getPhrasesByCategory(cat.id, langCode);
                    const done = list.filter((p) => masteredIdSet.has(p.id)).length;
                    const isDone = list.length > 0 && done >= list.length;
                    const isCurrent = idx === currentFrontierIndex;
                    const isPartial = done > 0 && !isDone;
                    const prevDone =
                      idx > 0 &&
                      survivalService
                        .getPhrasesByCategory(categories[idx - 1].id, langCode)
                        .every((p) => masteredIdSet.has(p.id));

                    return (
                      <React.Fragment key={`ms_${cat.id}`}>
                        {idx > 0 && (
                          <View
                            style={[
                              styles.milestoneConnectorLine,
                              prevDone && styles.milestoneConnectorDone,
                            ]}
                          />
                        )}
                        <TouchableOpacity
                          onPress={() => {
                            HapticsManager.light();
                            setFocusedUnitId(cat.id);
                          }}
                          style={[
                            styles.milestoneDot,
                            isDone && styles.milestoneDotDone,
                            isPartial && styles.milestoneDotPartial,
                            isCurrent && styles.milestoneDotCurrent,
                          ]}
                        />
                      </React.Fragment>
                    );
                  })}
                </View>
              </View>

              {/* ── Vertical Line-Connected Progressive Pathway ── */}
              <View style={styles.pathwayWrapper}>
                {categories.map((cat, idx) => {
                  const phrasesInCat = survivalService.getPhrasesByCategory(
                    cat.id,
                    langCode
                  );
                  const totalInCat = phrasesInCat.length || cat.phraseCount || 5;
                  const masteredInCat = phrasesInCat.filter((p) =>
                    masteredIdSet.has(p.id)
                  ).length;
                  const doing = getDoingStage(masteredInCat, totalInCat);
                  const isComplete = doing.level === 3;
                  const isFrontier = idx === currentFrontierIndex;
                  const isExpanded = activeSpineUnitId === cat.id;
                  const isLast = idx === categories.length - 1;
                  const isOfflineCached = downloadedPacks.includes(cat.packId);
                  const stageHeading = STAGE_HEADERS[idx];

                  // Node geometric fill & shape rotation (Circle -> Squircle -> Diamond -> Pill)
                  const nodeBg = isComplete
                    ? T.mint
                    : isFrontier
                    ? T.yellow
                    : isExpanded
                    ? T.violetSoft
                    : T.white;
                  const nodeRadius =
                    idx % 3 === 0 ? 24 : idx % 3 === 1 ? 15 : 18;

                  const lineRatio = Math.min(
                    1,
                    masteredInCat / Math.max(1, totalInCat)
                  );

                  return (
                    <View key={cat.id}>
                      {/* Architectural Stage Rule Line */}
                      {stageHeading && (
                        <View style={styles.stageRuleRow}>
                          <Text style={styles.stageRuleLabel}>{stageHeading}</Text>
                          <View style={styles.stageRuleLine} />
                        </View>
                      )}

                      <View style={styles.pathRow}>
                        {/* ── Left Geometric Spine: Node + Progress Ring + Vertical Connector Line ── */}
                        <View style={styles.spineCol}>
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              HapticsManager.light();
                              setFocusedUnitId(cat.id);
                            }}
                            style={styles.nodeTouchWrap}
                          >
                            {/* Outer SVG Circular Progress Line around Node */}
                            <Svg
                              width={58}
                              height={58}
                              viewBox="0 0 58 58"
                              style={styles.nodeRingSvg}
                            >
                              <Circle
                                cx={29}
                                cy={29}
                                r={26}
                                stroke="#E2E8F0"
                                strokeWidth={2.5}
                                fill="none"
                              />
                              {lineRatio > 0 && (
                                <Circle
                                  cx={29}
                                  cy={29}
                                  r={26}
                                  stroke={isComplete ? T.mintDark : T.violet}
                                  strokeWidth={3}
                                  fill="none"
                                  strokeDasharray={`${Math.round(163 * lineRatio)} 163`}
                                  strokeLinecap="round"
                                  transform="rotate(-90 29 29)"
                                />
                              )}
                            </Svg>

                            <View
                              style={[
                                styles.geoNode,
                                {
                                  backgroundColor: nodeBg,
                                  borderRadius: nodeRadius,
                                },
                                (isExpanded || isFrontier) && styles.geoNodeElevated,
                              ]}
                            >
                              {isComplete ? (
                                <Check size={20} color={T.slate} strokeWidth={3} />
                              ) : (
                                getUnitVectorIcon(cat.id, T.slate, 19)
                              )}
                            </View>
                          </TouchableOpacity>

                          {/* Vertical SVG Connector Line to Next Level */}
                          {!isLast && (
                            <View style={styles.connectorWrap}>
                              <Svg width={12} height="100%" style={styles.connectorSvg}>
                                {isComplete ? (
                                  <Line
                                    x1={6}
                                    y1={0}
                                    x2={6}
                                    y2="100%"
                                    stroke={T.slate}
                                    strokeWidth={2.5}
                                  />
                                ) : doing.level > 0 ? (
                                  <>
                                    <Line
                                      x1={6}
                                      y1={0}
                                      x2={6}
                                      y2="100%"
                                      stroke="#CBD5E1"
                                      strokeWidth={2.5}
                                      strokeDasharray="5, 5"
                                    />
                                    <Line
                                      x1={6}
                                      y1={0}
                                      x2={6}
                                      y2={`${Math.round(lineRatio * 100)}%`}
                                      stroke={T.violet}
                                      strokeWidth={3}
                                    />
                                  </>
                                ) : (
                                  <Line
                                    x1={6}
                                    y1={0}
                                    x2={6}
                                    y2="100%"
                                    stroke="#CBD5E1"
                                    strokeWidth={2.2}
                                    strokeDasharray="5, 5"
                                  />
                                )}
                              </Svg>
                            </View>
                          )}
                        </View>

                        {/* ── Right Level Content + Segmented "Level of Doing" Lines ── */}
                        <View
                          style={[
                            styles.levelContentCol,
                            !isLast && { paddingBottom: isExpanded ? 24 : 20 },
                          ]}
                        >
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => {
                              HapticsManager.light();
                              setFocusedUnitId(cat.id);
                            }}
                            style={[
                              styles.levelHeaderBox,
                              isExpanded && styles.levelHeaderBoxActive,
                            ]}
                          >
                            <View style={styles.levelTopLineRow}>
                              <Text style={styles.levelIndexNum}>
                                {String(idx + 1).padStart(2, '0')}
                              </Text>
                              <Text style={styles.levelTitleText} numberOfLines={1}>
                                {cat.label}
                              </Text>
                              {isOfflineCached && (
                                <WifiOff
                                  size={12}
                                  color={T.mintDark}
                                  strokeWidth={2.4}
                                />
                              )}
                            </View>

                            {/* Segmented Phrase-by-Phrase Progress Lines (1 line segment per phrase) */}
                            <View style={styles.phraseSegmentsRow}>
                              {phrasesInCat.map((p) => {
                                const done = masteredIdSet.has(p.id);
                                return (
                                  <View
                                    key={`seg_${p.id}`}
                                    style={[
                                      styles.phraseLineSegment,
                                      done && {
                                        backgroundColor: isComplete
                                          ? T.mint
                                          : T.violet,
                                      },
                                    ]}
                                  />
                                );
                              })}
                            </View>

                            {/* 3-Tier "Level of Doing" Status Line */}
                            <View style={styles.doingMetaRow}>
                              <View style={styles.doingTierLines}>
                                {[1, 2, 3].map((tier) => (
                                  <View
                                    key={tier}
                                    style={[
                                      styles.doingTierTick,
                                      doing.level >= tier && {
                                        backgroundColor: doing.lineColor,
                                        borderColor: T.slate,
                                      },
                                    ]}
                                  />
                                ))}
                                <Text style={styles.doingStageText}>
                                  {doing.label}
                                </Text>
                              </View>
                              <Text style={styles.doingFractionText}>
                                {masteredInCat}/{totalInCat}
                              </Text>
                            </View>

                            {/* Expanded Progressive Action Drawer for Active / Selected Level */}
                            {isExpanded && (
                              <View style={styles.expandedDrawer}>
                                <Text style={styles.expandedDesc}>
                                  {cat.description}
                                </Text>

                                {/* 3 Linear Steps of Doing This Level */}
                                <View style={styles.stepLinesList}>
                                  <TouchableOpacity
                                    style={styles.stepLineItem}
                                    onPress={() => handleOpenPhraseList(cat.id)}
                                  >
                                    <View
                                      style={[
                                        styles.stepLineBar,
                                        { backgroundColor: T.yellow },
                                      ]}
                                    />
                                    <BookOpen
                                      size={14}
                                      color={T.slate}
                                      strokeWidth={2.4}
                                    />
                                    <Text style={styles.stepLineText}>
                                      1. Read & listen to phrases
                                    </Text>
                                    <ArrowRight
                                      size={13}
                                      color={T.slateMuted}
                                      strokeWidth={2.4}
                                    />
                                  </TouchableOpacity>

                                  <TouchableOpacity
                                    style={styles.stepLineItem}
                                    onPress={() =>
                                      launchDrillSession({
                                        title: `${cat.label} · Builder`,
                                        mode: 'builder',
                                        phrases: phrasesInCat,
                                        categoryKey: cat.id,
                                      })
                                    }
                                  >
                                    <View
                                      style={[
                                        styles.stepLineBar,
                                        {
                                          backgroundColor:
                                            doing.level >= 2 ? T.violet : '#CBD5E1',
                                        },
                                      ]}
                                    />
                                    <Puzzle
                                      size={14}
                                      color={T.slate}
                                      strokeWidth={2.4}
                                    />
                                    <Text style={styles.stepLineText}>
                                      2. Build sentences with word tiles
                                    </Text>
                                    <ArrowRight
                                      size={13}
                                      color={T.slateMuted}
                                      strokeWidth={2.4}
                                    />
                                  </TouchableOpacity>

                                  <TouchableOpacity
                                    style={styles.stepLineItem}
                                    onPress={() =>
                                      launchDrillSession({
                                        title: `${cat.label} · Match & Listen`,
                                        mode: 'listening',
                                        phrases: phrasesInCat,
                                        categoryKey: cat.id,
                                      })
                                    }
                                  >
                                    <View
                                      style={[
                                        styles.stepLineBar,
                                        {
                                          backgroundColor:
                                            doing.level >= 3 ? T.mint : '#CBD5E1',
                                        },
                                      ]}
                                    />
                                    <Ear
                                      size={14}
                                      color={T.slate}
                                      strokeWidth={2.4}
                                    />
                                    <Text style={styles.stepLineText}>
                                      3. Ear training & recall check
                                    </Text>
                                    <ArrowRight
                                      size={13}
                                      color={T.slateMuted}
                                      strokeWidth={2.4}
                                    />
                                  </TouchableOpacity>
                                </View>

                                <View style={styles.expandedButtonsRow}>
                                  <TouchableOpacity
                                    style={styles.phrasesBtn}
                                    onPress={() => handleOpenPhraseList(cat.id)}
                                  >
                                    <Text style={styles.phrasesBtnText}>
                                      Phrases ({totalInCat})
                                    </Text>
                                  </TouchableOpacity>

                                  <AnimatedPressable
                                    style={styles.startLevelBtn}
                                    onPress={() =>
                                      launchDrillSession({
                                        title: cat.label,
                                        mode: 'mixed',
                                        phrases: phrasesInCat,
                                        categoryKey: cat.id,
                                      })
                                    }
                                  >
                                    <Text style={styles.startLevelBtnText}>
                                      {doing.level === 0
                                        ? 'Start Level'
                                        : isComplete
                                        ? 'Review Level'
                                        : 'Continue'}
                                    </Text>
                                    <ArrowRight
                                      size={14}
                                      color="#FFFFFF"
                                      strokeWidth={2.7}
                                    />
                                  </AnimatedPressable>
                                </View>
                              </View>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            /* ── Selected Level Phrase List View (Line-Driven Mastery) ── */
            activeCategoryObj && (
              <View>
                <View style={styles.detailHeader}>
                  <TouchableOpacity style={styles.backBtn} onPress={handleBackToPath}>
                    <ArrowLeft size={15} color={T.slate} strokeWidth={2.6} />
                    <Text style={styles.backBtnText}>Path</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.speedPill}
                    onPress={toggleSpeechSpeed}
                  >
                    <Gauge size={13} color={T.slate} strokeWidth={2.4} />
                    <Text style={styles.speedPillText}>{speechRate}x</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.detailSummaryBox}>
                  <View style={styles.detailTitleRow}>
                    <View style={styles.detailIconTile}>
                      {getUnitVectorIcon(activeCategoryObj.id, T.slate, 20)}
                    </View>
                    <View style={{ flex: 1, paddingLeft: 12 }}>
                      <Text style={styles.detailTitle}>
                        {activeCategoryObj.label}
                      </Text>
                      <Text style={styles.detailSub}>
                        {activeCategoryObj.description}
                      </Text>
                    </View>
                  </View>

                  {/* Segmented Phrase Completion Lines */}
                  <View style={[styles.phraseSegmentsRow, { marginTop: 14 }]}>
                    {categoryPhrases.map((p) => (
                      <View
                        key={`dseg_${p.id}`}
                        style={[
                          styles.phraseLineSegmentTall,
                          masteredIdSet.has(p.id) && { backgroundColor: T.mint },
                        ]}
                      />
                    ))}
                  </View>

                  <View style={styles.detailActionRow}>
                    <AnimatedPressable
                      style={styles.detailPracticeBtn}
                      onPress={() =>
                        launchDrillSession({
                          title: activeCategoryObj.label,
                          mode: 'mixed',
                          phrases: categoryPhrases,
                          categoryKey: activeCategoryObj.id,
                        })
                      }
                    >
                      <Text style={styles.detailPracticeBtnText}>
                        Practice All {categoryPhrases.length} Phrases
                      </Text>
                      <ArrowRight size={15} color={T.slate} strokeWidth={2.7} />
                    </AnimatedPressable>

                    <TouchableOpacity
                      style={styles.detailModeIconBtn}
                      onPress={() =>
                        launchDrillSession({
                          title: `${activeCategoryObj.label} · Match`,
                          mode: 'match',
                          phrases: categoryPhrases,
                          categoryKey: activeCategoryObj.id,
                        })
                      }
                    >
                      <Layers size={16} color={T.slate} strokeWidth={2.4} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.detailModeIconBtn,
                        downloadedPacks.includes(activeCategoryObj.packId) && {
                          backgroundColor: T.mint,
                        },
                      ]}
                      onPress={() =>
                        handleStartDownloadPack(activeCategoryObj.packId)
                      }
                    >
                      {downloadedPacks.includes(activeCategoryObj.packId) ? (
                        <Check size={16} color={T.slate} strokeWidth={2.8} />
                      ) : (
                        <Download size={16} color={T.slate} strokeWidth={2.4} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Connected Phrase List along Left Mastery Line */}
                <View style={{ marginTop: 6 }}>
                  {categoryPhrases.map((phrase, pIdx) => {
                    const isChecked = masteredIdSet.has(phrase.id);
                    const isPlaying = playingPhraseId === phrase.id;
                    const isExpanded = expandedPhraseIds.includes(phrase.id);
                    const disp = splitPhraseDisplay(phrase.text);
                    const hasDetails = Boolean(
                      (phrase.chunks && phrase.chunks.length > 0) || phrase.tip
                    );
                    const isLastPhrase = pIdx === categoryPhrases.length - 1;

                    return (
                      <View key={phrase.id} style={styles.phraseTimelineRow}>
                        {/* Left Phrase Connector Line */}
                        <View style={styles.phraseRailCol}>
                          <TouchableOpacity
                            onPress={() => togglePhraseCheck(phrase.id)}
                            style={[
                              styles.phraseCheckDot,
                              isChecked && styles.phraseCheckDotDone,
                            ]}
                          >
                            {isChecked ? (
                              <Check size={12} color={T.slate} strokeWidth={3} />
                            ) : (
                              <Text style={styles.phraseStepNum}>{pIdx + 1}</Text>
                            )}
                          </TouchableOpacity>
                          {!isLastPhrase && (
                            <View
                              style={[
                                styles.phraseRailLine,
                                isChecked && { backgroundColor: T.mint },
                              ]}
                            />
                          )}
                        </View>

                        {/* Phrase Card */}
                        <View
                          style={[
                            styles.phraseCard,
                            isPlaying && { backgroundColor: T.yellowSoft },
                          ]}
                        >
                          <View style={styles.phraseItemMain}>
                            <View style={{ flex: 1, paddingRight: 10 }}>
                              <Text style={styles.phraseScriptText}>
                                {disp.japanese}
                              </Text>
                              {disp.romaji !== disp.japanese && (
                                <Text style={styles.phraseRomajiText}>
                                  {disp.romaji}
                                </Text>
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
                                  <VolumeX
                                    size={15}
                                    color="#FFFFFF"
                                    strokeWidth={2.5}
                                  />
                                ) : (
                                  <Volume2
                                    size={15}
                                    color={T.slate}
                                    strokeWidth={2.5}
                                  />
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
                                  {isExpanded
                                    ? 'Hide word breakdown'
                                    : 'Word breakdown'}
                                </Text>
                                {isExpanded ? (
                                  <ChevronUp
                                    size={14}
                                    color={T.slate}
                                    strokeWidth={2.5}
                                  />
                                ) : (
                                  <ChevronDown
                                    size={14}
                                    color={T.slate}
                                    strokeWidth={2.5}
                                  />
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
                                              language: langCode,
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
                                    <View style={styles.tipLineNote}>
                                      <View style={styles.tipLeftAccentLine} />
                                      <Text style={styles.usageTipText}>
                                        {phrase.tip}
                                      </Text>
                                    </View>
                                  ) : null}
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )
          )}
        </ScrollView>

        {/* ── Interactive Practice Drills ── */}
        <PhrasePracticeModal
          visible={drillVisible}
          title={drillTitle}
          mode={drillMode}
          languageCode={langCode}
          phrases={drillPhrases}
          onClose={() => setDrillVisible(false)}
          onComplete={handleDrillComplete}
        />

        {/* ── On-Demand Offline Audio Sheet ── */}
        <Modal
          visible={offlineModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setOfflineModalVisible(false)}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Offline Audio Packs</Text>
                <TouchableOpacity
                  onPress={() => setOfflineModalVisible(false)}
                  style={styles.sheetCloseBtn}
                >
                  <X size={17} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ marginTop: 12 }}
              >
                {packs.map((pack) => {
                  const isDownloaded = downloadedPacks.includes(pack.id);
                  const isDownloading = downloadingPackId === pack.id;

                  return (
                    <View key={pack.id} style={styles.offlinePackRow}>
                      <View style={styles.detailIconTile}>
                        {getUnitVectorIcon(pack.category, T.slate, 18)}
                      </View>
                      <View style={{ flex: 1, paddingHorizontal: 12 }}>
                        <Text style={styles.offlinePackTitle}>{pack.title}</Text>
                        <Text style={styles.offlinePackSub}>
                          {pack.phraseCount} phrases · {pack.sizeBytes}
                        </Text>
                      </View>

                      {isDownloaded ? (
                        <TouchableOpacity
                          style={styles.savedPackPill}
                          onPress={() => toggleDownloadPack(pack.id)}
                        >
                          <Check size={13} color={T.slate} strokeWidth={2.8} />
                          <Text style={styles.savedPackText}>Saved</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={styles.downloadPackPill}
                          onPress={() => handleStartDownloadPack(pack.id)}
                          disabled={isDownloading}
                        >
                          <Text style={styles.downloadPackText}>
                            {isDownloading ? 'Saving...' : 'Save'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* ── Single-Phrase Pronunciation Check Sheet ── */}
        <Modal
          visible={practicePhrase !== null}
          animationType="slide"
          transparent
          onRequestClose={closePronunciationPractice}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Pronunciation Check</Text>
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
                      <Text style={styles.sheetListenText}>Play Reference</Text>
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
                        ? 'Checking pronunciation...'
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
                            ? 'Clear & natural'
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
    paddingBottom: 120,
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
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langSwitchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 2,
    ...TravelTheme.shadows.popXs,
  },
  langSwitchSegment: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  langSwitchSegmentActive: {
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  langSwitchText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    letterSpacing: 0.4,
  },
  langSwitchTextActive: {
    color: T.slate,
  },
  iconPillBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.white,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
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
  masterLineCard: {
    backgroundColor: T.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 22,
    ...TravelTheme.shadows.popSm,
  },
  masterLineLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  masterLineTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  masterLineMeta: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateMuted,
  },
  milestoneTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  milestoneConnectorLine: {
    flex: 1,
    height: 2.5,
    backgroundColor: '#E2E8F0',
  },
  milestoneConnectorDone: {
    backgroundColor: T.slate,
  },
  milestoneDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  milestoneDotPartial: {
    backgroundColor: T.violetSoft,
    borderColor: T.slate,
  },
  milestoneDotDone: {
    backgroundColor: T.mint,
    borderColor: T.slate,
  },
  milestoneDotCurrent: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: T.yellow,
    borderColor: T.slate,
  },
  pathwayWrapper: {
    paddingTop: 2,
  },
  stageRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    marginTop: 4,
  },
  stageRuleLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    letterSpacing: 0.9,
  },
  stageRuleLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E2E8F0',
  },
  pathRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  spineCol: {
    width: 62,
    alignItems: 'center',
  },
  nodeTouchWrap: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeRingSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  geoNode: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  geoNodeElevated: {
    ...TravelTheme.shadows.popXs,
  },
  connectorWrap: {
    flex: 1,
    width: 12,
    minHeight: 28,
    alignItems: 'center',
  },
  connectorSvg: {
    flex: 1,
  },
  levelContentCol: {
    flex: 1,
    paddingLeft: 12,
  },
  levelHeaderBox: {
    backgroundColor: T.white,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  levelHeaderBoxActive: {
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  levelTopLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  levelIndexNum: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
  },
  levelTitleText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  phraseSegmentsRow: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: 9,
  },
  phraseLineSegment: {
    flex: 1,
    height: 4.5,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  phraseLineSegmentTall: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  doingMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  doingTierLines: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  doingTierTick: {
    width: 12,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },
  doingStageText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginLeft: 4,
  },
  doingFractionText: {
    fontSize: 11.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  expandedDrawer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  expandedDesc: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    lineHeight: 18,
    marginBottom: 12,
  },
  stepLinesList: {
    gap: 8,
    marginBottom: 14,
  },
  stepLineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.slateSoft,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 11,
    gap: 9,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  stepLineBar: {
    width: 4,
    height: 16,
    borderRadius: 2,
  },
  stepLineText: {
    flex: 1,
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  expandedButtonsRow: {
    flexDirection: 'row',
    gap: 9,
  },
  phrasesBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phrasesBtnText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  startLevelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  startLevelBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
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
  detailSummaryBox: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 18,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 18,
    ...TravelTheme.shadows.popMd,
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIconTile: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: T.yellowSoft,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  detailSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
    lineHeight: 17,
  },
  detailActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  detailPracticeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.yellow,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  detailPracticeBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  detailModeIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  phraseTimelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  phraseRailCol: {
    width: 34,
    alignItems: 'center',
  },
  phraseCheckDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: T.slate,
    backgroundColor: T.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  phraseCheckDotDone: {
    backgroundColor: T.mint,
  },
  phraseStepNum: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  phraseRailLine: {
    flex: 1,
    width: 2.5,
    backgroundColor: '#E2E8F0',
  },
  phraseCard: {
    flex: 1,
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    marginLeft: 10,
    marginBottom: 12,
    ...TravelTheme.shadows.popSm,
  },
  phraseItemMain: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  slowCircleBtn: {
    width: 34,
    height: 27,
    borderRadius: 14,
    backgroundColor: T.mintSoft,
    borderWidth: 1.8,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinkMicCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    borderRadius: 13,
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
  tipLineNote: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    paddingVertical: 2,
  },
  tipLeftAccentLine: {
    width: 3,
    borderRadius: 2,
    backgroundColor: T.violet,
  },
  usageTipText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    lineHeight: 17,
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
  offlinePackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  offlinePackTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  offlinePackSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  downloadPackPill: {
    backgroundColor: T.violet,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
  },
  downloadPackText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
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
