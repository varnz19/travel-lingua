import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  Check,
  CheckCircle2,
  Flame,
  Gauge,
  Mic,
  RotateCcw,
  Volume2,
  X,
  Zap,
} from 'lucide-react-native';
import { TravelTheme } from '../constants/TravelTheme';
import {
  CourseLanguageCode,
  splitPhraseDisplay,
  survivalService,
  TravelPhrase,
} from '../services/survivalService';
import { ttsService } from '../services/ttsService';
import { sttService } from '../services/sttService';
import { scorePronunciationAccuracy } from '../services/pronunciationScorer';
import { HapticsManager } from '../utils/HapticsManager';
import { AnimatedPressable } from './AnimatedPressable';
import { GeometricCanvas } from './GeometricShapes';

const T = TravelTheme.colors;
const LETTER_FILLS = [T.yellow, T.mint, T.pink, T.violetSoft];

export type PracticeDrillMode =
  | 'mixed'
  | 'builder'
  | 'listening'
  | 'match'
  | 'speaking';

type ExerciseKind =
  | 'listen_pick'
  | 'word_builder'
  | 'choose_jp'
  | 'match_pairs'
  | 'speak_phrase';

interface WordTile {
  id: string;
  label: string;
  subLabel?: string;
}

interface MatchPairItem {
  phraseId: string;
  leftLabel: string;
  leftSub: string;
  rightLabel: string;
  audioText: string;
}

interface DrillExercise {
  id: string;
  kind: ExerciseKind;
  phrase: TravelPhrase;
  options?: TravelPhrase[];
  targetTokens?: string[];
  tileBank?: WordTile[];
  matchItems?: MatchPairItem[];
  isRetry?: boolean;
}

export interface PracticeSessionResult {
  xpEarned: number;
  accuracy: number;
  masteredPhraseIds: string[];
}

interface PhrasePracticeModalProps {
  visible: boolean;
  title: string;
  mode?: PracticeDrillMode;
  languageCode?: CourseLanguageCode;
  phrases: TravelPhrase[];
  onClose: () => void;
  onComplete: (result: PracticeSessionResult) => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function getPhraseTokens(phrase: TravelPhrase): { label: string; sub?: string }[] {
  if (phrase.chunks && phrase.chunks.length >= 2) {
    return phrase.chunks.map((c) => ({
      label: c.romaji.replace(/[?!.,]/g, '').trim(),
      sub: c.script,
    }));
  }
  const { romaji } = splitPhraseDisplay(phrase.text);
  const words = romaji
    .replace(/[?!.,]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  return words.map((w) => ({ label: w }));
}

function buildExercises(
  sourcePhrases: TravelPhrase[],
  mode: PracticeDrillMode,
  languageCode: CourseLanguageCode = 'ja'
): DrillExercise[] {
  const allPhrases = survivalService.getAllPhrases(languageCode);
  const pool = sourcePhrases.length > 0 ? sourcePhrases : allPhrases.slice(0, 6);
  const selected = shuffleArray(pool).slice(0, Math.min(6, Math.max(4, pool.length)));

  const pickDistractors = (target: TravelPhrase, count: number): TravelPhrase[] => {
    const others = allPhrases.filter((p) => p.id !== target.id);
    return shuffleArray(others).slice(0, count);
  };

  if (mode === 'match') {
    const rounds: DrillExercise[] = [];
    const roundCount = Math.min(3, Math.max(2, Math.ceil(pool.length / 3)));
    for (let r = 0; r < roundCount; r += 1) {
      const batch = shuffleArray(pool.length >= 4 ? pool : allPhrases).slice(0, 4);
      rounds.push({
        id: `match_${r}_${Date.now()}`,
        kind: 'match_pairs',
        phrase: batch[0],
        matchItems: batch.map((p) => {
          const disp = splitPhraseDisplay(p.text);
          return {
            phraseId: p.id,
            leftLabel: disp.romaji,
            leftSub: disp.japanese !== disp.romaji ? disp.japanese : p.pronunciation,
            rightLabel: p.translation,
            audioText: disp.japanese,
          };
        }),
      });
    }
    return rounds;
  }

  return selected.map((phrase, idx) => {
    let kind: ExerciseKind = 'choose_jp';

    if (mode === 'builder') {
      const tokens = getPhraseTokens(phrase);
      kind = tokens.length >= 2 ? 'word_builder' : 'choose_jp';
    } else if (mode === 'listening') {
      kind = 'listen_pick';
    } else if (mode === 'speaking') {
      kind = 'speak_phrase';
    } else {
      const tokens = getPhraseTokens(phrase);
      const cycle: ExerciseKind[] = [
        'listen_pick',
        tokens.length >= 2 ? 'word_builder' : 'choose_jp',
        'choose_jp',
        'match_pairs',
        'speak_phrase',
        tokens.length >= 2 ? 'word_builder' : 'listen_pick',
      ];
      kind = cycle[idx % cycle.length];
    }

    if (kind === 'match_pairs') {
      const companions = shuffleArray(
        (pool.length >= 4 ? pool : allPhrases).filter((p) => p.id !== phrase.id)
      ).slice(0, 3);
      const batch = shuffleArray([phrase, ...companions]);
      return {
        id: `ex_${idx}_${phrase.id}`,
        kind: 'match_pairs',
        phrase,
        matchItems: batch.map((p) => {
          const disp = splitPhraseDisplay(p.text);
          return {
            phraseId: p.id,
            leftLabel: disp.romaji,
            leftSub: disp.japanese !== disp.romaji ? disp.japanese : p.pronunciation,
            rightLabel: p.translation,
            audioText: disp.japanese,
          };
        }),
      };
    }

    if (kind === 'word_builder') {
      const rawTokens = getPhraseTokens(phrase);
      const targetTokens = rawTokens.map((t) => t.label);
      const baseDistractors =
        languageCode === 'hi'
          ? ['hai', 'kahaan', 'kripya', 'dijiye', 'kitne', 'nahi', 'mera', 'aap']
          : ['desu', 'kudasai', 'doko', 'ikura', 'wa', 'arigatou', 'hai', 'eigo'];
      const distractorPool = baseDistractors.filter(
        (w) => !targetTokens.some((t) => t.toLowerCase() === w.toLowerCase())
      );
      const extraWords = shuffleArray(distractorPool).slice(0, 2);

      const tileBank: WordTile[] = shuffleArray([
        ...rawTokens.map((t, tIdx) => ({
          id: `t_${phrase.id}_${tIdx}`,
          label: t.label,
          subLabel: t.sub,
        })),
        ...extraWords.map((w, dIdx) => ({
          id: `d_${phrase.id}_${dIdx}`,
          label: w,
        })),
      ]);

      return {
        id: `ex_${idx}_${phrase.id}`,
        kind: 'word_builder',
        phrase,
        targetTokens,
        tileBank,
      };
    }

    const options = shuffleArray([phrase, ...pickDistractors(phrase, 3)]);
    return {
      id: `ex_${idx}_${phrase.id}`,
      kind,
      phrase,
      options,
    };
  });
}

export function PhrasePracticeModal({
  visible,
  title,
  mode = 'mixed',
  languageCode = 'ja',
  phrases,
  onClose,
  onComplete,
}: PhrasePracticeModalProps) {
  const [exercises, setExercises] = useState<DrillExercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);

  const [shuffledRight, setShuffledRight] = useState<MatchPairItem[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPairFlash, setWrongPairFlash] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [spokenScore, setSpokenScore] = useState<number | null>(null);

  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [initialCount, setInitialCount] = useState(1);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [sessionFinished, setSessionFinished] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      const built = buildExercises(phrases, mode, languageCode);
      setExercises(built);
      setInitialCount(built.length);
      setCurrentIndex(0);
      setSelectedOptionId(null);
      setPlacedTileIds([]);
      setMatchedIds([]);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setCheckedStatus('idle');
      setCombo(0);
      setBestCombo(0);
      setXpEarned(0);
      setFirstTryCorrect(0);
      setMasteredIds([]);
      setSessionFinished(false);
      setIsRecording(false);
      setSpokenScore(null);
      setSpokenTranscript('');
    } else {
      ttsService.stop();
      sttService.stopListening();
    }
  }, [visible, phrases, mode, languageCode]);

  const currentExercise = exercises[currentIndex];

  useEffect(() => {
    if (!visible || !currentExercise || sessionFinished) return;

    setSelectedOptionId(null);
    setPlacedTileIds([]);
    setMatchedIds([]);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setWrongPairFlash(false);
    setCheckedStatus('idle');
    setIsRecording(false);
    setSpokenScore(null);
    setSpokenTranscript('');

    if (currentExercise.kind === 'match_pairs' && currentExercise.matchItems) {
      setShuffledRight(shuffleArray(currentExercise.matchItems));
    }

    if (currentExercise.kind === 'listen_pick') {
      const disp = splitPhraseDisplay(currentExercise.phrase.text);
      const timer = setTimeout(() => {
        ttsService.speak(disp.japanese, { language: languageCode, rate: 0.9 });
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, currentExercise?.id, visible, sessionFinished, languageCode]);

  useEffect(() => {
    if (!isRecording) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 420, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 420, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording, pulseAnim]);

  const speakJapanese = (phraseText: string, rate: number = 0.9) => {
    HapticsManager.light();
    const disp = splitPhraseDisplay(phraseText);
    ttsService.speak(disp.japanese, { language: languageCode, rate });
  };

  const markCorrect = (phraseIdsToCredit: string[], bonusXp: number = 15) => {
    HapticsManager.success();
    setCheckedStatus('correct');
    const nextCombo = combo + 1;
    setCombo(nextCombo);
    setBestCombo((prev) => Math.max(prev, nextCombo));
    const comboBonus = nextCombo >= 3 ? 5 : 0;
    setXpEarned((prev) => prev + bonusXp + comboBonus);
    if (!currentExercise?.isRetry) {
      setFirstTryCorrect((prev) => prev + 1);
    }
    setMasteredIds((prev) => Array.from(new Set([...prev, ...phraseIdsToCredit])));
  };

  const markWrong = () => {
    HapticsManager.light();
    setCheckedStatus('wrong');
    setCombo(0);
    if (currentExercise && !currentExercise.isRetry) {
      setExercises((prev) => [
        ...prev,
        {
          ...currentExercise,
          id: `${currentExercise.id}_retry_${Date.now()}`,
          isRetry: true,
        },
      ]);
    }
  };

  const handleTapMatchSide = (side: 'left' | 'right', item: MatchPairItem) => {
    if (checkedStatus !== 'idle' || matchedIds.includes(item.phraseId)) return;

    HapticsManager.light();
    if (side === 'left') {
      ttsService.speak(item.audioText, { language: languageCode, rate: 0.92 });
      const nextLeft = selectedLeftId === item.phraseId ? null : item.phraseId;
      setSelectedLeftId(nextLeft);
      if (nextLeft && selectedRightId) evaluatePair(nextLeft, selectedRightId);
    } else {
      const nextRight = selectedRightId === item.phraseId ? null : item.phraseId;
      setSelectedRightId(nextRight);
      if (selectedLeftId && nextRight) evaluatePair(selectedLeftId, nextRight);
    }
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    if (leftId === rightId) {
      HapticsManager.success();
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);

      const totalPairs = currentExercise?.matchItems?.length || 4;
      if (nextMatched.length >= totalPairs) {
        markCorrect(nextMatched, 20);
      }
    } else {
      setWrongPairFlash(true);
      setCombo(0);
      setTimeout(() => {
        setWrongPairFlash(false);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 380);
    }
  };

  const handleCheckAnswer = () => {
    if (!currentExercise || checkedStatus !== 'idle') return;

    if (
      currentExercise.kind === 'listen_pick' ||
      currentExercise.kind === 'choose_jp'
    ) {
      if (!selectedOptionId) return;
      if (selectedOptionId === currentExercise.phrase.id) {
        speakJapanese(currentExercise.phrase.text, 0.92);
        markCorrect([currentExercise.phrase.id], 15);
      } else {
        speakJapanese(currentExercise.phrase.text, 0.85);
        markWrong();
      }
      return;
    }

    if (currentExercise.kind === 'word_builder') {
      if (placedTileIds.length === 0) return;
      const bank = currentExercise.tileBank || [];
      const userWords = placedTileIds
        .map((id) => bank.find((t) => t.id === id)?.label || '')
        .join(' ')
        .toLowerCase()
        .trim();
      const expectedWords = (currentExercise.targetTokens || [])
        .join(' ')
        .toLowerCase()
        .trim();

      if (userWords === expectedWords) {
        speakJapanese(currentExercise.phrase.text, 0.92);
        markCorrect([currentExercise.phrase.id], 20);
      } else {
        speakJapanese(currentExercise.phrase.text, 0.85);
        markWrong();
      }
    }
  };

  const handleStartSpeakCheck = async () => {
    if (!currentExercise) return;
    HapticsManager.medium();
    setIsRecording(true);
    setSpokenScore(null);
    setSpokenTranscript('');

    await sttService.startListening({
      language: languageCode,
      onFinalResult: (spokenText) => {
        setIsRecording(false);
        const res = scorePronunciationAccuracy(
          spokenText,
          currentExercise.phrase.text,
          languageCode
        );
        setSpokenTranscript(res.spokenText || spokenText);
        setSpokenScore(res.score);
        if (res.score >= 65) {
          markCorrect([currentExercise.phrase.id], 20);
        } else {
          markWrong();
        }
      },
      onError: () => {
        setIsRecording(false);
        setSpokenScore(0);
        setSpokenTranscript('');
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });
  };

  const handleSkipSpeaking = () => {
    HapticsManager.light();
    sttService.stopListening();
    setIsRecording(false);
    handleNextStep();
  };

  const handleNextStep = () => {
    HapticsManager.light();
    ttsService.stop();
    if (currentIndex + 1 < exercises.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const finalXp = Math.max(25, xpEarned);
      const accuracy = Math.min(
        100,
        Math.round((firstTryCorrect / Math.max(1, initialCount)) * 100)
      );
      setXpEarned(finalXp);
      setSessionFinished(true);
      onComplete({
        xpEarned: finalXp,
        accuracy,
        masteredPhraseIds: masteredIds,
      });
    }
  };

  const progressRatio = useMemo(() => {
    if (sessionFinished) return 1;
    if (exercises.length === 0) return 0;
    const completed = currentIndex + (checkedStatus === 'correct' ? 1 : 0);
    return Math.min(1, completed / exercises.length);
  }, [currentIndex, exercises.length, checkedStatus, sessionFinished]);

  const canCheck = useMemo(() => {
    if (!currentExercise || checkedStatus !== 'idle') return false;
    if (currentExercise.kind === 'listen_pick' || currentExercise.kind === 'choose_jp') {
      return Boolean(selectedOptionId);
    }
    if (currentExercise.kind === 'word_builder') {
      return placedTileIds.length > 0;
    }
    return false;
  }, [currentExercise, checkedStatus, selectedOptionId, placedTileIds.length]);

  const phraseDisplay = currentExercise
    ? splitPhraseDisplay(currentExercise.phrase.text)
    : { romaji: '', japanese: '' };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <GeometricCanvas>
          <View style={styles.wrapper}>
            {/* ── Segmented Line Progress Header ── */}
            <View style={styles.topHeader}>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => {
                  ttsService.stop();
                  sttService.stopListening();
                  onClose();
                }}
              >
                <X size={17} color={T.slate} strokeWidth={2.6} />
              </TouchableOpacity>

              <View style={styles.segmentedLinesRow}>
                {exercises.map((ex, idx) => {
                  const isDone =
                    sessionFinished ||
                    idx < currentIndex ||
                    (idx === currentIndex && checkedStatus === 'correct');
                  const isCurrent = !sessionFinished && idx === currentIndex && !isDone;
                  return (
                    <View
                      key={ex.id}
                      style={[
                        styles.headerLineSegment,
                        isDone && styles.headerLineSegmentDone,
                        isCurrent && styles.headerLineSegmentCurrent,
                      ]}
                    />
                  );
                })}
              </View>

              <View style={styles.comboPill}>
                <Flame size={13} color={T.slate} strokeWidth={2.5} />
                <Text style={styles.pillCountText}>{combo}</Text>
              </View>

              <View style={styles.xpPill}>
                <Zap size={13} color={T.slate} strokeWidth={2.5} />
                <Text style={styles.pillCountText}>+{xpEarned}</Text>
              </View>
            </View>

            {/* ── Session Summary Poster ── */}
            {sessionFinished ? (
              <ScrollView
                contentContainerStyle={styles.summaryContainer}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.summaryCard}>
                  <View style={styles.awardTile}>
                    <Award size={36} color={T.slate} strokeWidth={2.4} />
                  </View>
                  <Text style={styles.completeRuleLabel}>LEVEL COMPLETE</Text>
                  <Text style={styles.summaryTitle}>Great Round!</Text>
                  <Text style={styles.summarySub}>
                    You finished {title} and locked in essential{' '}
                    {languageCode === 'hi' ? 'Hindi' : 'Japanese'} building blocks.
                  </Text>

                  <View style={styles.statsRow}>
                    <View style={[styles.statBox, { backgroundColor: T.yellowSoft }]}>
                      <Text style={styles.statLabel}>XP EARNED</Text>
                      <Text style={styles.statVal}>+{xpEarned}</Text>
                    </View>
                    <View style={[styles.statBox, { backgroundColor: T.mintSoft }]}>
                      <Text style={styles.statLabel}>ACCURACY</Text>
                      <Text style={styles.statVal}>
                        {Math.min(
                          100,
                          Math.round((firstTryCorrect / Math.max(1, initialCount)) * 100)
                        )}
                        %
                      </Text>
                    </View>
                    <View style={[styles.statBox, { backgroundColor: T.pinkSoft }]}>
                      <Text style={styles.statLabel}>STREAK</Text>
                      <Text style={styles.statVal}>{bestCombo}x</Text>
                    </View>
                  </View>
                </View>

                <AnimatedPressable style={styles.primaryPillBtn} onPress={onClose}>
                  <Text style={styles.primaryPillText}>Back to Learn →</Text>
                </AnimatedPressable>
              </ScrollView>
            ) : currentExercise ? (
              <>
                <ScrollView
                  contentContainerStyle={styles.exerciseBody}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.kickerRow}>
                    <Text style={styles.kickerLabel}>
                      {currentExercise.isRetry
                        ? 'REVIEW MISSED'
                        : currentExercise.kind === 'listen_pick'
                        ? 'LISTENING'
                        : currentExercise.kind === 'word_builder'
                        ? 'PHRASE BUILDER'
                        : currentExercise.kind === 'match_pairs'
                        ? 'MATCH PAIRS'
                        : currentExercise.kind === 'speak_phrase'
                        ? 'SPEAK ALOUD'
                        : 'CHOOSE PHRASE'}
                    </Text>
                    <View style={styles.kickerRuleLine} />
                    <Text style={styles.stepFraction}>
                      {currentIndex + 1} / {exercises.length}
                    </Text>
                  </View>

                  {/* ── 1. LISTEN & PICK ── */}
                  {currentExercise.kind === 'listen_pick' && (
                    <View>
                      <Text style={styles.promptTitle}>What did you hear?</Text>

                      <View style={styles.audioStageCard}>
                        <AnimatedPressable
                          style={styles.speakerPopBtn}
                          onPress={() => speakJapanese(currentExercise.phrase.text, 0.92)}
                        >
                          <Volume2 size={26} color="#FFFFFF" strokeWidth={2.5} />
                        </AnimatedPressable>

                        <AnimatedPressable
                          style={styles.slowPopBtn}
                          onPress={() => speakJapanese(currentExercise.phrase.text, 0.62)}
                        >
                          <Gauge size={17} color={T.slate} strokeWidth={2.4} />
                          <Text style={styles.slowPopText}>Slow</Text>
                        </AnimatedPressable>

                        <View style={{ flex: 1, paddingLeft: 6 }}>
                          <Text style={styles.audioScriptPreview}>
                            {phraseDisplay.japanese}
                          </Text>
                          <Text style={styles.audioScriptHint}>Tap to replay audio</Text>
                        </View>
                      </View>

                      <View style={styles.optionsList}>
                        {(currentExercise.options || []).map((opt, idx) => {
                          const isSelected = selectedOptionId === opt.id;
                          const isCorrectOpt =
                            checkedStatus !== 'idle' &&
                            opt.id === currentExercise.phrase.id;
                          const isWrongSelected =
                            checkedStatus === 'wrong' && isSelected && !isCorrectOpt;

                          return (
                            <AnimatedPressable
                              key={opt.id}
                              disabled={checkedStatus !== 'idle'}
                              style={[
                                styles.geoOptionCard,
                                isSelected && styles.geoOptionSelected,
                                isCorrectOpt && styles.geoOptionCorrect,
                                isWrongSelected && styles.geoOptionWrong,
                              ]}
                              onPress={() => setSelectedOptionId(opt.id)}
                            >
                              <View
                                style={[
                                  styles.letterSquare,
                                  {
                                    backgroundColor: isCorrectOpt
                                      ? T.mint
                                      : LETTER_FILLS[idx % 4],
                                  },
                                ]}
                              >
                                <Text style={styles.letterSquareText}>
                                  {String.fromCharCode(65 + idx)}
                                </Text>
                              </View>
                              <Text style={styles.optionMainText}>{opt.translation}</Text>
                            </AnimatedPressable>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* ── 2. WORD BUILDER ── */}
                  {currentExercise.kind === 'word_builder' && (
                    <View>
                      <Text style={styles.promptTitle}>Build this phrase</Text>

                      <View style={styles.promptBanner}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.promptBannerTag}>ENGLISH</Text>
                          <Text style={styles.promptBannerText}>
                            "{currentExercise.phrase.translation}"
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.miniSpeakerCircle}
                          onPress={() => speakJapanese(currentExercise.phrase.text, 0.88)}
                        >
                          <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.answerTray}>
                        {placedTileIds.length === 0 ? (
                          <Text style={styles.answerPlaceholder}>
                            Tap the geometric word tiles below in order
                          </Text>
                        ) : (
                          <View style={styles.tilesWrap}>
                            {placedTileIds.map((tileId) => {
                              const tile = (currentExercise.tileBank || []).find(
                                (t) => t.id === tileId
                              );
                              if (!tile) return null;
                              return (
                                <TouchableOpacity
                                  key={tile.id}
                                  activeOpacity={0.85}
                                  disabled={checkedStatus !== 'idle'}
                                  style={styles.wordTilePlaced}
                                  onPress={() => {
                                    HapticsManager.light();
                                    setPlacedTileIds((prev) =>
                                      prev.filter((id) => id !== tile.id)
                                    );
                                  }}
                                >
                                  <Text style={styles.wordTileLabel}>{tile.label}</Text>
                                  {tile.subLabel ? (
                                    <Text style={styles.wordTileSub}>{tile.subLabel}</Text>
                                  ) : null}
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}
                      </View>

                      <View style={styles.tilesWrapCenter}>
                        {(currentExercise.tileBank || []).map((tile) => {
                          const isUsed = placedTileIds.includes(tile.id);
                          return (
                            <TouchableOpacity
                              key={tile.id}
                              activeOpacity={0.85}
                              disabled={isUsed || checkedStatus !== 'idle'}
                              style={[styles.wordTileBank, isUsed && styles.wordTileEmpty]}
                              onPress={() => {
                                HapticsManager.light();
                                if (tile.subLabel) {
                                  ttsService.speak(tile.subLabel, {
                                    language: languageCode,
                                    rate: 0.95,
                                  });
                                }
                                setPlacedTileIds((prev) => [...prev, tile.id]);
                              }}
                            >
                              <Text
                                style={[
                                  styles.wordTileLabel,
                                  isUsed && { color: 'transparent' },
                                ]}
                              >
                                {tile.label}
                              </Text>
                              {tile.subLabel ? (
                                <Text
                                  style={[
                                    styles.wordTileSub,
                                    isUsed && { color: 'transparent' },
                                  ]}
                                >
                                  {tile.subLabel}
                                </Text>
                              ) : null}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* ── 3. CHOOSE JAPANESE PHRASE ── */}
                  {currentExercise.kind === 'choose_jp' && (
                    <View>
                      <Text style={styles.promptTitle}>Select the right phrase</Text>

                      <View style={styles.promptBanner}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.promptBannerTag}>
                            {currentExercise.phrase.categoryLabel.toUpperCase()}
                          </Text>
                          <Text style={styles.promptBannerText}>
                            "{currentExercise.phrase.translation}"
                          </Text>
                        </View>
                      </View>

                      <View style={styles.optionsList}>
                        {(currentExercise.options || []).map((opt, idx) => {
                          const disp = splitPhraseDisplay(opt.text);
                          const isSelected = selectedOptionId === opt.id;
                          const isCorrectOpt =
                            checkedStatus !== 'idle' &&
                            opt.id === currentExercise.phrase.id;
                          const isWrongSelected =
                            checkedStatus === 'wrong' && isSelected && !isCorrectOpt;

                          return (
                            <AnimatedPressable
                              key={opt.id}
                              disabled={checkedStatus !== 'idle'}
                              style={[
                                styles.geoOptionCard,
                                isSelected && styles.geoOptionSelected,
                                isCorrectOpt && styles.geoOptionCorrect,
                                isWrongSelected && styles.geoOptionWrong,
                              ]}
                              onPress={() => {
                                speakJapanese(opt.text, 0.92);
                                setSelectedOptionId(opt.id);
                              }}
                            >
                              <View
                                style={[
                                  styles.letterSquare,
                                  { backgroundColor: LETTER_FILLS[idx % 4] },
                                ]}
                              >
                                <Text style={styles.letterSquareText}>
                                  {String.fromCharCode(65 + idx)}
                                </Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.optionJpMain}>{disp.japanese}</Text>
                                <Text style={styles.optionJpSub}>
                                  {disp.romaji} · {opt.pronunciation}
                                </Text>
                              </View>
                              <Volume2 size={17} color={T.slate} strokeWidth={2.3} />
                            </AnimatedPressable>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* ── 4. TAP TO MATCH PAIRS ── */}
                  {currentExercise.kind === 'match_pairs' && (
                    <View>
                      <Text style={styles.promptTitle}>Match the pairs</Text>

                      <View style={styles.matchGrid}>
                        <View style={styles.matchColumn}>
                          {(currentExercise.matchItems || []).map((item) => {
                            const isDone = matchedIds.includes(item.phraseId);
                            const isSelected = selectedLeftId === item.phraseId;
                            return (
                              <TouchableOpacity
                                key={`L_${item.phraseId}`}
                                activeOpacity={0.85}
                                disabled={isDone}
                                style={[
                                  styles.matchCard,
                                  isSelected && styles.geoOptionSelected,
                                  isSelected && wrongPairFlash && styles.geoOptionWrong,
                                  isDone && styles.matchCardDone,
                                ]}
                                onPress={() => handleTapMatchSide('left', item)}
                              >
                                <Text
                                  style={[
                                    styles.matchPrimaryText,
                                    isDone && { color: T.slateMuted },
                                  ]}
                                  numberOfLines={2}
                                >
                                  {item.leftLabel}
                                </Text>
                                <Text
                                  style={[
                                    styles.matchSecondaryText,
                                    isDone && { color: T.slateMuted },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {item.leftSub}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        <View style={styles.matchColumn}>
                          {shuffledRight.map((item) => {
                            const isDone = matchedIds.includes(item.phraseId);
                            const isSelected = selectedRightId === item.phraseId;
                            return (
                              <TouchableOpacity
                                key={`R_${item.phraseId}`}
                                activeOpacity={0.85}
                                disabled={isDone}
                                style={[
                                  styles.matchCard,
                                  isSelected && styles.geoOptionSelected,
                                  isSelected && wrongPairFlash && styles.geoOptionWrong,
                                  isDone && styles.matchCardDone,
                                ]}
                                onPress={() => handleTapMatchSide('right', item)}
                              >
                                <Text
                                  style={[
                                    styles.matchMeaningText,
                                    isDone && { color: T.slateMuted },
                                  ]}
                                  numberOfLines={3}
                                >
                                  {item.rightLabel}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    </View>
                  )}

                  {/* ── 5. SPEAK ALOUD ── */}
                  {currentExercise.kind === 'speak_phrase' && (
                    <View>
                      <Text style={styles.promptTitle}>Say this phrase</Text>

                      <View style={styles.speakCard}>
                        <Text style={styles.speakScript}>{phraseDisplay.japanese}</Text>
                        <Text style={styles.speakRomaji}>{phraseDisplay.romaji}</Text>
                        <Text style={styles.speakPhonetic}>
                          {currentExercise.phrase.pronunciation}
                        </Text>
                        <View style={styles.speakMeaningPill}>
                          <Text style={styles.speakMeaning}>
                            {currentExercise.phrase.translation}
                          </Text>
                        </View>

                        <View style={styles.speakAudioActions}>
                          <TouchableOpacity
                            style={styles.geoSmallPillBtn}
                            onPress={() => speakJapanese(currentExercise.phrase.text, 0.9)}
                          >
                            <Volume2 size={15} color={T.slate} strokeWidth={2.4} />
                            <Text style={styles.geoSmallPillText}>Listen</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.geoSmallPillBtn,
                              { backgroundColor: T.yellowSoft },
                            ]}
                            onPress={() =>
                              speakJapanese(currentExercise.phrase.text, 0.62)
                            }
                          >
                            <Gauge size={15} color={T.slate} strokeWidth={2.4} />
                            <Text style={styles.geoSmallPillText}>Slow</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.micCenter}>
                        <Animated.View
                          style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}
                        >
                          <TouchableOpacity
                            activeOpacity={0.85}
                            style={[
                              styles.micPopButton,
                              isRecording && { backgroundColor: T.pink },
                            ]}
                            disabled={isRecording || checkedStatus === 'correct'}
                            onPress={handleStartSpeakCheck}
                          >
                            {isRecording ? (
                              <ActivityIndicator color="#FFFFFF" size="small" />
                            ) : (
                              <Mic size={24} color="#FFFFFF" strokeWidth={2.5} />
                            )}
                            <Text style={styles.micPopLabel}>
                              {isRecording ? 'Listening...' : 'Tap to Speak'}
                            </Text>
                          </TouchableOpacity>
                        </Animated.View>

                        {spokenScore !== null && (
                          <Text style={styles.spokenMeta}>
                            Score: {spokenScore}%
                            {spokenTranscript ? ` · Heard "${spokenTranscript}"` : ''}
                          </Text>
                        )}

                        {checkedStatus === 'idle' && (
                          <TouchableOpacity
                            style={styles.skipSpeakLink}
                            onPress={handleSkipSpeaking}
                          >
                            <Text style={styles.skipSpeakText}>
                              Can't speak right now →
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}
                </ScrollView>

                {/* ── Bottom Pop Feedback Dock ── */}
                <View
                  style={[
                    styles.bottomBar,
                    checkedStatus === 'correct' && styles.bottomBarCorrect,
                    checkedStatus === 'wrong' && styles.bottomBarWrong,
                  ]}
                >
                  {checkedStatus === 'correct' ? (
                    <View style={styles.feedbackSheet}>
                      <View style={styles.feedbackRow}>
                        <CheckCircle2 size={21} color={T.slate} strokeWidth={2.7} />
                        <Text style={styles.feedbackHeading}>
                          Spot on!{combo >= 3 ? ` · ${combo}x Streak` : ''}
                        </Text>
                      </View>
                      {currentExercise.phrase.tip ? (
                        <Text style={styles.feedbackNote}>
                          {currentExercise.phrase.tip}
                        </Text>
                      ) : null}
                      <AnimatedPressable
                        style={styles.primaryPillBtn}
                        onPress={handleNextStep}
                      >
                        <Text style={styles.primaryPillText}>Continue →</Text>
                      </AnimatedPressable>
                    </View>
                  ) : checkedStatus === 'wrong' ? (
                    <View style={styles.feedbackSheet}>
                      <View style={styles.feedbackRow}>
                        <RotateCcw size={19} color={T.slate} strokeWidth={2.6} />
                        <Text style={styles.feedbackHeading}>
                          Queued for quick review
                        </Text>
                      </View>
                      <Text style={styles.solutionCallout}>
                        {currentExercise.phrase.text} — {currentExercise.phrase.translation}
                      </Text>
                      <AnimatedPressable
                        style={[styles.primaryPillBtn, { backgroundColor: T.yellow }]}
                        onPress={handleNextStep}
                      >
                        <Text style={[styles.primaryPillText, { color: T.slate }]}>
                          Got It →
                        </Text>
                      </AnimatedPressable>
                    </View>
                  ) : currentExercise.kind === 'match_pairs' ||
                    currentExercise.kind === 'speak_phrase' ? null : (
                    <AnimatedPressable
                      style={[
                        styles.primaryPillBtn,
                        !canCheck && styles.primaryPillBtnDisabled,
                      ]}
                      disabled={!canCheck}
                      onPress={handleCheckAnswer}
                    >
                      <Check
                        size={18}
                        color={canCheck ? '#FFFFFF' : T.slateMuted}
                        strokeWidth={2.8}
                      />
                      <Text
                        style={[
                          styles.primaryPillText,
                          !canCheck && { color: T.slateMuted },
                        ]}
                      >
                        Check Answer
                      </Text>
                    </AnimatedPressable>
                  )}
                </View>
              </>
            ) : null}
          </View>
        </GeometricCanvas>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: T.white,
  },
  wrapper: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 18,
    paddingBottom: 14,
    gap: 10,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  segmentedLinesRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerLineSegment: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  headerLineSegmentCurrent: {
    backgroundColor: T.yellow,
    height: 8,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  headerLineSegmentDone: {
    backgroundColor: T.mint,
  },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.yellow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 3,
    ...TravelTheme.shadows.popXs,
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violetSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 3,
    ...TravelTheme.shadows.popXs,
  },
  pillCountText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  exerciseBody: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 36,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  kickerLabel: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.9,
  },
  kickerRuleLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E2E8F0',
  },
  completeRuleLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.mintDark,
    letterSpacing: 1,
    marginTop: 14,
  },
  stepFraction: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
  },
  promptTitle: {
    fontSize: 25,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.4,
    marginBottom: 18,
  },
  audioStageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
    padding: 16,
    backgroundColor: T.white,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  speakerPopBtn: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: T.violet,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.button,
  },
  slowPopBtn: {
    height: 62,
    paddingHorizontal: 15,
    borderRadius: 20,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    ...TravelTheme.shadows.button,
  },
  slowPopText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  audioScriptPreview: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  audioScriptHint: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    marginTop: 2,
  },
  optionsList: {
    gap: 11,
  },
  geoOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 13,
    ...TravelTheme.shadows.button,
  },
  geoOptionSelected: {
    backgroundColor: T.violetSoft,
    ...TravelTheme.shadows.popMd,
  },
  geoOptionCorrect: {
    backgroundColor: T.mintSoft,
  },
  geoOptionWrong: {
    backgroundColor: T.coralSoft,
  },
  letterSquare: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterSquareText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  optionMainText: {
    flex: 1,
    fontSize: 15.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  optionJpMain: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  optionJpSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  promptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violetSoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 18,
    gap: 12,
    ...TravelTheme.shadows.popSm,
  },
  promptBannerTag: {
    fontSize: 10,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  promptBannerText: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  miniSpeakerCircle: {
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
  answerTray: {
    minHeight: 94,
    backgroundColor: T.slateSoft,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: T.slate,
    borderStyle: 'dashed',
    padding: 14,
    justifyContent: 'center',
    marginBottom: 22,
  },
  answerPlaceholder: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
    textAlign: 'center',
  },
  tilesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  tilesWrapCenter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  wordTilePlaced: {
    backgroundColor: T.yellow,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popSm,
  },
  wordTileBank: {
    backgroundColor: T.white,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popSm,
  },
  wordTileEmpty: {
    backgroundColor: T.slateSoft,
    borderColor: T.slateLine,
    shadowOpacity: 0,
    elevation: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: 'none' } as any) : {}),
  },
  wordTileLabel: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  wordTileSub: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  matchGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  matchColumn: {
    flex: 1,
    gap: 10,
  },
  matchCard: {
    minHeight: 74,
    backgroundColor: T.white,
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 2,
    borderColor: T.slate,
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  matchCardDone: {
    backgroundColor: T.mintSoft,
    opacity: 0.6,
  },
  matchPrimaryText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  matchSecondaryText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  matchMeaningText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  speakCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    ...TravelTheme.shadows.popMd,
  },
  speakScript: {
    fontSize: 25,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    textAlign: 'center',
  },
  speakRomaji: {
    fontSize: 16,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
    marginTop: 4,
    textAlign: 'center',
  },
  speakPhonetic: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 3,
  },
  speakMeaningPill: {
    backgroundColor: T.yellowSoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginTop: 12,
  },
  speakMeaning: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  speakAudioActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  geoSmallPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.mintSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.popXs,
  },
  geoSmallPillText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  micCenter: {
    alignItems: 'center',
    marginTop: 26,
  },
  micPopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 28,
    paddingVertical: 15,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 10,
    ...TravelTheme.shadows.popMd,
  },
  micPopLabel: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  spokenMeta: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 12,
  },
  skipSpeakLink: {
    marginTop: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipSpeakText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateMuted,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 2,
    borderTopColor: T.slate,
    backgroundColor: T.white,
  },
  bottomBarCorrect: {
    backgroundColor: T.mintSoft,
  },
  bottomBarWrong: {
    backgroundColor: T.coralSoft,
  },
  primaryPillBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  primaryPillBtnDisabled: {
    backgroundColor: T.slateSoft,
    borderColor: T.slateLine,
    shadowOpacity: 0,
    elevation: 0,
    ...(Platform.OS === 'web' ? ({ boxShadow: 'none' } as any) : {}),
  },
  primaryPillText: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  feedbackSheet: {
    gap: 9,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackHeading: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  solutionCallout: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  feedbackNote: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    lineHeight: 18,
  },
  summaryContainer: {
    padding: 22,
    alignItems: 'center',
  },
  summaryCard: {
    width: '100%',
    backgroundColor: T.white,
    borderRadius: 28,
    padding: 26,
    borderWidth: 2.5,
    borderColor: T.slate,
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 22,
    ...TravelTheme.shadows.popLg,
  },
  awardTile: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    ...TravelTheme.shadows.popSm,
  },
  summaryTitle: {
    fontSize: 27,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 10,
  },
  summarySub: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  statBox: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  statLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateSubtle,
    letterSpacing: 0.7,
  },
  statVal: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 4,
  },
});
