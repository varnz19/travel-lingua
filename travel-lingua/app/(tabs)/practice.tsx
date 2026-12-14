import React, { useContext, useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Animated,
  Alert,
  Image,
  Modal,
} from 'react-native';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { translatorService } from '../../services/translatorService';
import { ocrService, OCRResult } from '../../services/ocrService';
import { ttsService } from '../../services/ttsService';
import { sttService } from '../../services/sttService';
import { scorePronunciationAccuracy } from '../../services/pronunciationScorer';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge } from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import {
  Mic,
  Volume2,
  VolumeX,
  Bookmark,
  Copy,
  ArrowRightLeft,
  Sparkles,
  Trash2,
  Camera,
  ImageIcon,
  Wifi,
  WifiOff,
  X,
  ChevronDown,
  Check,
  Globe,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';

const T = TravelTheme.colors;

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
];

const QUICK_PAIRS = [
  { src: 'ja', tgt: 'en', label: '🇯🇵 日本語 ⇄ 🇺🇸 EN' },
  { src: 'en', tgt: 'ja', label: '🇺🇸 EN ⇄ 🇯🇵 日本語' },
  { src: 'en', tgt: 'es', label: '🇺🇸 EN ⇄ 🇪🇸 ES' },
  { src: 'en', tgt: 'fr', label: '🇺🇸 EN ⇄ 🇫🇷 FR' },
  { src: 'en', tgt: 'de', label: '🇺🇸 EN ⇄ 🇩🇪 DE' },
  { src: 'en', tgt: 'it', label: '🇺🇸 EN ⇄ 🇮🇹 IT' },
  { src: 'en', tgt: 'ko', label: '🇺🇸 EN ⇄ 🇰🇷 KO' },
  { src: 'en', tgt: 'zh', label: '🇺🇸 EN ⇄ 🇨🇳 ZH' },
];

export default function TranslateScreen() {
  const {
    addSavedPhrase,
    savedPhrases = [],
    deleteSavedPhrase,
    recordPracticeResult,
  } = useContext(ProfileContext);

  const [activeSegment, setActiveSegment] = useState<'text' | 'camera' | 'saved'>('text');

  const [sourceLang, setSourceLang] = useState<string>('ja');
  const [targetLang, setTargetLang] = useState<string>('en');
  const [langPickerModal, setLangPickerModal] = useState<'source' | 'target' | null>(null);

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(0.85);

  const [isDictating, setIsDictating] = useState(false);

  const toggleSpeechRate = () => {
    HapticsManager.light();
    setSpeechRate((prev) => (prev === 0.85 ? 1.0 : prev === 1.0 ? 0.75 : 0.85));
  };

  const [isPracticing, setIsPracticing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [accuracyScore, setAccuracyScore] = useState<number | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');

  const [ocrImageUri, setOcrImageUri] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);
  const resultFadeAnim = useRef(new Animated.Value(0)).current;
  const ocrFadeAnim = useRef(new Animated.Value(0)).current;

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getLangObj = (code: string): LanguageOption => {
    return (
      SUPPORTED_LANGUAGES.find((l) => l.code === code) || {
        code,
        name: code.toUpperCase(),
        nativeName: code.toUpperCase(),
        flag: '🌐',
      }
    );
  };

  const swapLanguageDirection = () => {
    HapticsManager.medium();
    const prevSource = sourceLang;
    const prevTarget = targetLang;
    setSourceLang(prevTarget);
    setTargetLang(prevSource);
    setInputText(translatedText || '');
    setTranslatedText(inputText || '');
  };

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

  useEffect(() => {
    if (!inputText.trim() || inputText.trim().length < 2) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const res = await translatorService.translate(inputText, sourceLang, targetLang);
        setTranslatedText(res.translatedText);
        setPronunciation(res.pronunciation || '');
        setIsSaved(false);
        resultFadeAnim.setValue(0);
        Animated.timing(resultFadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }).start();
      } catch (_e) {}
    }, 450);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [inputText, sourceLang, targetLang]);

  const animateScoreReveal = (targetScore: number) => {
    scoreAnim.setValue(0);
    const listenerId = scoreAnim.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });

    Animated.timing(scoreAnim, {
      toValue: targetScore,
      duration: 900,
      useNativeDriver: false,
    }).start(() => {
      scoreAnim.removeListener(listenerId);
    });
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    HapticsManager.medium();
    setLoading(true);
    setIsPracticing(false);
    setAccuracyScore(null);
    try {
      const res = await translatorService.translate(inputText, sourceLang, targetLang);
      setTranslatedText(res.translatedText);
      setPronunciation(res.pronunciation || '');
      setIsSaved(false);
      resultFadeAnim.setValue(0);
      Animated.timing(resultFadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } catch (_e) {
      setTranslatedText(`[${targetLang.toUpperCase()}] ${inputText}`);
      setPronunciation(`Phonetics for: ${inputText}`);
      resultFadeAnim.setValue(1);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSpeak = async (text: string, lang: string = targetLang) => {
    if (isPlayingAudio) {
      HapticsManager.light();
      await ttsService.stop();
      setIsPlayingAudio(false);
      return;
    }

    if (!text || !text.trim()) return;

    HapticsManager.medium();
    setIsPlayingAudio(true);

    await ttsService.speak(text, {
      language: lang,
      rate: speechRate,
      onStart: () => setIsPlayingAudio(true),
      onDone: () => setIsPlayingAudio(false),
      onStopped: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false),
    });
  };

  const handleCopy = async (text: string) => {
    HapticsManager.light();
    await Clipboard.setStringAsync(text);
  };

  const handleBookmark = () => {
    if (!translatedText) return;
    HapticsManager.success();
    addSavedPhrase(inputText || translatedText, translatedText, pronunciation);
    setIsSaved(true);
  };

  const handleToggleDictation = async () => {
    if (isDictating) {
      HapticsManager.light();
      await sttService.stopListening();
      setIsDictating(false);
      return;
    }

    HapticsManager.medium();
    setIsDictating(true);

    await sttService.startListening({
      language: sourceLang,
      onStart: () => setIsDictating(true),
      onInterimResult: (interim) => {
        setInputText(interim);
      },
      onFinalResult: (final) => {
        setInputText(final);
        setIsDictating(false);
        HapticsManager.success();
      },
      onError: () => {
        setIsDictating(false);
      },
      onEnd: () => {
        setIsDictating(false);
      },
    });
  };

  const startInlinePractice = async () => {
    HapticsManager.medium();
    setIsPracticing(true);
    setIsRecording(true);
    setAccuracyScore(null);
    setPracticeFeedback('');
    setLastSpokenText('');

    const targetText = translatedText || inputText || 'Arigatou gozaimasu';

    await sttService.startListening({
      language: targetLang,
      onFinalResult: (spokenText) => {
        const result = scorePronunciationAccuracy(spokenText, targetText, targetLang);
        setIsRecording(false);
        setAccuracyScore(result.score);
        setPracticeFeedback(result.feedback);
        setLastSpokenText(result.spokenText);
        animateScoreReveal(result.score);
        recordPracticeResult(
          'sp_custom_' + Date.now(),
          result.score,
          targetText,
          result.accuracyRating
        );
        if (result.score >= 75) {
          HapticsManager.success();
        } else {
          HapticsManager.light();
        }
      },
      onError: () => {
        setIsRecording(false);
        setAccuracyScore(0);
        setPracticeFeedback('No speech detected. Please speak clearly into the mic.');
        setLastSpokenText('');
        animateScoreReveal(0);
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });
  };

  const handleTakePhoto = async () => {
    HapticsManager.medium();
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera access is required.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]) {
      processOCRImage(result.assets[0].uri);
    }
  };

  const handlePickFromLibrary = async () => {
    HapticsManager.medium();
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Photo library access is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      processOCRImage(result.assets[0].uri);
    }
  };

  const processOCRImage = async (uri: string) => {
    setOcrImageUri(uri);
    setOcrLoading(true);
    setOcrResult(null);

    ocrFadeAnim.setValue(0);
    Animated.timing(ocrFadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }).start();

    try {
      const result = await ocrService.extractTextFromImage(uri);
      setOcrResult(result);
      HapticsManager.success();
      setInputText(result.extractedText);
      setLoading(true);
      try {
        if (result.translatedText) {
          setTranslatedText(result.translatedText);
          setPronunciation('');
          setIsSaved(false);
          resultFadeAnim.setValue(1);
        } else {
          const translationRes = await translatorService.translate(
            result.extractedText,
            (result.detectedLanguage as any) || 'ja',
            targetLang === 'ja' ? 'en' : targetLang
          );
          setTranslatedText(translationRes.translatedText);
          setPronunciation(translationRes.pronunciation || '');
          setIsSaved(false);
          resultFadeAnim.setValue(0);
          Animated.timing(resultFadeAnim, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }).start();
        }
      } catch (_e) {
        setTranslatedText(`[Translation] ${result.extractedText}`);
        resultFadeAnim.setValue(1);
      } finally {
        setLoading(false);
      }
    } catch (e: any) {
      Alert.alert('OCR Failed', e?.message || 'Could not extract text. Try a clearer photo.');
    } finally {
      setOcrLoading(false);
    }
  };

  const dismissOCRPreview = () => {
    HapticsManager.light();
    setOcrImageUri(null);
    setOcrResult(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* ── Header ───────────────────────────────────── */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Translator</Text>
            <Text style={styles.headerSub}>Voice, text & camera menu scanner</Text>
          </View>

          {/* ── Clean White Pill Segment Bar ──────────────── */}
          <View style={styles.segmentContainer}>
            {[
              { id: 'text', label: 'Translate' },
              { id: 'camera', label: 'Camera' },
              { id: 'saved', label: `Saved (${savedPhrases.length})` },
            ].map((seg) => {
              const active = activeSegment === seg.id;
              return (
                <TouchableOpacity
                  key={seg.id}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  onPress={() => {
                    HapticsManager.light();
                    setActiveSegment(seg.id as any);
                  }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {seg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── SEGMENT 1: VOICE & TEXT TRANSLATOR ─────────── */}
          {activeSegment === 'text' && (
            <View>
              {/* Quick Language Pair Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickPairsScroll}
                style={styles.quickPairsWrapper}
              >
                {QUICK_PAIRS.map((pair, idx) => {
                  const isActive = sourceLang === pair.src && targetLang === pair.tgt;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.quickPairChip, isActive && styles.quickPairChipActive]}
                      onPress={() => {
                        HapticsManager.light();
                        setSourceLang(pair.src);
                        setTargetLang(pair.tgt);
                      }}
                    >
                      <Text
                        style={[styles.quickPairText, isActive && styles.quickPairTextActive]}
                      >
                        {pair.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Language Direction Selector Bar */}
              <View style={styles.langSelectorRow}>
                <TouchableOpacity
                  style={styles.langPill}
                  onPress={() => {
                    HapticsManager.light();
                    setLangPickerModal('source');
                  }}
                >
                  <Text style={styles.langFlag}>{getLangObj(sourceLang).flag}</Text>
                  <Text style={styles.langNameText} numberOfLines={1}>
                    {getLangObj(sourceLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slateMuted} strokeWidth={2.3} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.swapBtnCircle}
                  onPress={swapLanguageDirection}
                  activeOpacity={0.75}
                >
                  <ArrowRightLeft size={14} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.langPill}
                  onPress={() => {
                    HapticsManager.light();
                    setLangPickerModal('target');
                  }}
                >
                  <Text style={styles.langFlag}>{getLangObj(targetLang).flag}</Text>
                  <Text style={styles.langNameText} numberOfLines={1}>
                    {getLangObj(targetLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slateMuted} strokeWidth={2.3} />
                </TouchableOpacity>
              </View>

              {/* Pure White Input Card */}
              <View style={styles.inputCard}>
                <TextInput
                  style={styles.textInput}
                  placeholder={
                    isDictating
                      ? `Listening in ${getLangObj(sourceLang).name}...`
                      : sourceLang === 'ja'
                      ? 'Type Japanese or romaji (e.g. Konnichiwa)...'
                      : `Type ${getLangObj(sourceLang).name} text...`
                  }
                  placeholderTextColor={isDictating ? T.violetDark : T.slateMuted}
                  value={inputText}
                  onChangeText={setInputText}
                  multiline
                />
                <View style={styles.inputActionRow}>
                  {inputText.trim() ? (
                    <TouchableOpacity
                      style={styles.inputSpeakerBtn}
                      onPress={() => handleToggleSpeak(inputText, sourceLang)}
                    >
                      <Volume2 size={16} color={T.slate} strokeWidth={2.4} />
                    </TouchableOpacity>
                  ) : null}

                  <AnimatedPressable
                    style={[styles.roundToolBtn, isDictating && styles.micBtnActive]}
                    onPress={handleToggleDictation}
                  >
                    <Mic
                      size={17}
                      color={isDictating ? '#FFFFFF' : T.slate}
                      strokeWidth={2.3}
                    />
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={styles.roundToolBtn}
                    onPress={() => setActiveSegment('camera')}
                  >
                    <Camera size={17} color={T.slate} strokeWidth={2.3} />
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={styles.translateBtn}
                    onPress={handleTranslate}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Text style={styles.translateBtnText}>Translate</Text>
                        <Sparkles size={14} color="#FFFFFF" strokeWidth={2.4} />
                      </>
                    )}
                  </AnimatedPressable>
                </View>
              </View>

              {/* Pure White Result Card */}
              {translatedText ? (
                <Animated.View style={[styles.resultCard, { opacity: resultFadeAnim }]}>
                  <View style={styles.resultHeaderRow}>
                    <StickerBadge
                      label={getLangObj(targetLang).name.toUpperCase()}
                      bg={T.mintSoft}
                    />
                    <View style={styles.quickActions}>
                      <TouchableOpacity
                        style={styles.speedBadge}
                        onPress={toggleSpeechRate}
                        accessibilityLabel="Speech Speed"
                      >
                        <Text style={styles.speedBadgeText}>{speechRate}x</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.actionIcon,
                          { backgroundColor: T.yellowSoft },
                          isPlayingAudio && styles.actionIconActive,
                        ]}
                        onPress={() => handleToggleSpeak(translatedText, targetLang)}
                      >
                        {isPlayingAudio ? (
                          <VolumeX size={15} color="#FFFFFF" strokeWidth={2.4} />
                        ) : (
                          <Volume2 size={15} color={T.slate} strokeWidth={2.4} />
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionIcon}
                        onPress={() => handleCopy(translatedText)}
                      >
                        <Copy size={14} color={T.slate} strokeWidth={2.3} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.actionIcon,
                          isSaved && { backgroundColor: T.pinkSoft },
                        ]}
                        onPress={handleBookmark}
                      >
                        <Bookmark
                          size={14}
                          color={T.slate}
                          fill={isSaved ? T.pink : 'none'}
                          strokeWidth={2.3}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.translatedMainText}>{translatedText}</Text>

                  {inputText ? (
                    <View style={styles.sourceBox}>
                      <Text style={styles.sourceLabel}>
                        {getLangObj(sourceLang).name.toUpperCase()}
                      </Text>
                      <Text style={styles.sourceText}>{inputText}</Text>
                    </View>
                  ) : null}

                  {pronunciation ? (
                    <Text style={styles.pronunciationSub}>🗣️ {pronunciation}</Text>
                  ) : null}

                  <View style={styles.divider} />

                  <Animated.View style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}>
                    <AnimatedPressable
                      style={[
                        styles.inlinePracticeBtn,
                        isRecording && styles.inlinePracticeBtnRecording,
                      ]}
                      onPress={startInlinePractice}
                      disabled={isRecording}
                    >
                      <Mic
                        size={17}
                        color={isRecording ? '#FFFFFF' : T.slate}
                        strokeWidth={2.4}
                      />
                      <Text
                        style={[
                          styles.inlinePracticeBtnText,
                          isRecording && { color: '#FFFFFF' },
                        ]}
                      >
                        {isRecording ? 'Listening...' : 'Practice Pronouncing'}
                      </Text>
                    </AnimatedPressable>
                  </Animated.View>

                  {isPracticing && (
                    <View style={styles.feedbackContainer}>
                      {isRecording ? (
                        <View style={styles.listeningBox}>
                          <ActivityIndicator size="small" color={T.violet} />
                          <Text style={styles.listeningText}>
                            Scoring your pronunciation...
                          </Text>
                        </View>
                      ) : accuracyScore !== null ? (
                        <View style={styles.scoreBox}>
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
                            <Text style={styles.scoreNum}>{displayScore}%</Text>
                          </View>
                          <View style={{ flex: 1, paddingLeft: 12 }}>
                            <Text style={styles.scoreTitle}>
                              {displayScore >= 90
                                ? 'Excellent accent!'
                                : displayScore >= 75
                                ? 'Good pronunciation!'
                                : displayScore >= 50
                                ? 'Needs practice'
                                : 'Try again'}
                            </Text>
                            {practiceFeedback ? (
                              <Text style={styles.scoreDetail}>{practiceFeedback}</Text>
                            ) : null}
                            {lastSpokenText ? (
                              <Text
                                style={[
                                  styles.scoreDetail,
                                  {
                                    marginTop: 3,
                                    fontFamily: 'PlusJakartaSans_700Bold',
                                    color: T.violetDark,
                                  },
                                ]}
                              >
                                Heard: "{lastSpokenText}"
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      ) : null}
                    </View>
                  )}
                </Animated.View>
              ) : null}
            </View>
          )}

          {/* ── SEGMENT 2: CAMERA SIGN SCANNER ─────────────── */}
          {activeSegment === 'camera' && (
            <View>
              <View style={styles.cameraActionCard}>
                <View style={styles.cameraIconTile}>
                  <Camera size={26} color={T.slate} strokeWidth={2.3} />
                </View>
                <Text style={styles.cameraCardTitle}>Sign & Menu Scanner</Text>
                <Text style={styles.cameraCardSub}>
                  Take a photo of street signs, transit maps, or menus to extract and translate text.
                </Text>

                <View style={styles.cameraBtnRow}>
                  <AnimatedPressable style={styles.primaryCameraBtn} onPress={handleTakePhoto}>
                    <Camera size={15} color="#FFFFFF" strokeWidth={2.4} />
                    <Text style={styles.primaryCameraBtnText}>Camera</Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={styles.secondaryCameraBtn}
                    onPress={handlePickFromLibrary}
                  >
                    <ImageIcon size={15} color={T.slate} strokeWidth={2.4} />
                    <Text style={styles.secondaryCameraBtnText}>Gallery</Text>
                  </AnimatedPressable>
                </View>
              </View>

              {ocrImageUri && (
                <Animated.View style={[styles.ocrPreviewCard, { opacity: ocrFadeAnim }]}>
                  <View style={styles.ocrPreviewHeader}>
                    <StickerBadge label="SCANNED PHOTO" bg={T.yellowSoft} />
                    <TouchableOpacity style={styles.closeMiniBtn} onPress={dismissOCRPreview}>
                      <X size={15} color={T.slate} strokeWidth={2.4} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.ocrImageWrapper}>
                    <Image
                      source={{ uri: ocrImageUri }}
                      style={styles.ocrImage}
                      resizeMode="cover"
                    />
                  </View>

                  {ocrLoading && (
                    <View style={styles.ocrLoadingRow}>
                      <ActivityIndicator size="small" color={T.violet} />
                      <Text style={styles.ocrLoadingText}>Extracting text...</Text>
                    </View>
                  )}

                  {ocrResult && (
                    <View style={styles.ocrResultBox}>
                      <View style={styles.ocrResultHeaderRow}>
                        <Text style={styles.ocrResultRegion}>{ocrResult.regionDescription}</Text>
                        <View
                          style={[
                            styles.ocrNetworkBadge,
                            ocrResult.requiresNetwork
                              ? { backgroundColor: T.yellowSoft }
                              : { backgroundColor: T.mintSoft },
                          ]}
                        >
                          {ocrResult.requiresNetwork ? (
                            <Wifi size={11} color={T.slate} strokeWidth={2.4} />
                          ) : (
                            <WifiOff size={11} color={T.slate} strokeWidth={2.4} />
                          )}
                          <Text style={styles.ocrNetworkBadgeText}>
                            {ocrResult.requiresNetwork ? 'Cloud' : 'Offline'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.ocrExtractedText}>
                        {getLangObj(ocrResult.detectedLanguage || 'ja').flag}{' '}
                        {ocrResult.extractedText}
                      </Text>

                      {translatedText ? (
                        <View style={styles.ocrTranslationBox}>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 4,
                            }}
                          >
                            <Text style={styles.ocrTranslationLabel}>
                              {getLangObj(targetLang).name.toUpperCase()}
                            </Text>
                            <TouchableOpacity
                              style={styles.ocrAudioBtn}
                              onPress={() => handleToggleSpeak(translatedText, targetLang)}
                            >
                              <Volume2 size={14} color={T.slate} strokeWidth={2.4} />
                            </TouchableOpacity>
                          </View>
                          <Text style={styles.ocrTranslatedText}>{translatedText}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </Animated.View>
              )}
            </View>
          )}

          {/* ── SEGMENT 3: SAVED PHRASES ────────────────────── */}
          {activeSegment === 'saved' && (
            <View>
              {savedPhrases.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <Bookmark size={24} color={T.slate} strokeWidth={2.3} />
                  </View>
                  <Text style={styles.emptyTitle}>No Saved Phrases</Text>
                  <Text style={styles.emptySub}>
                    Bookmark translations to keep them handy offline.
                  </Text>
                </View>
              ) : (
                savedPhrases.map((item: any) => (
                  <AnimatedPressable key={item.id} style={styles.savedCard}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.savedPhraseText}>{item.phrase}</Text>
                      <Text style={styles.savedTranslation}>{item.translation}</Text>
                      {item.pronunciation ? (
                        <Text style={styles.savedPronunciation}>🗣️ {item.pronunciation}</Text>
                      ) : null}
                    </View>
                    <View style={styles.savedActions}>
                      <TouchableOpacity
                        style={[styles.savedIconBtn, { backgroundColor: T.yellowSoft }]}
                        onPress={() => handleToggleSpeak(item.phrase)}
                      >
                        <Volume2 size={15} color={T.slate} strokeWidth={2.4} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.savedIconBtn, { backgroundColor: T.coralSoft }]}
                        onPress={() => {
                          HapticsManager.light();
                          deleteSavedPhrase(item.id);
                        }}
                      >
                        <Trash2 size={15} color={T.slate} strokeWidth={2.4} />
                      </TouchableOpacity>
                    </View>
                  </AnimatedPressable>
                ))
              )}
            </View>
          )}
        </ScrollView>

        {/* Language Picker Bottom Sheet Modal */}
        <Modal
          visible={langPickerModal !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setLangPickerModal(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setLangPickerModal(null)}
          >
            <View style={styles.langPickerContainer}>
              <View style={styles.dragHandle} />
              <View style={styles.langPickerHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Globe size={17} color={T.violetDark} strokeWidth={2.4} />
                  <Text style={styles.langPickerTitle}>
                    {langPickerModal === 'source' ? 'Translate From' : 'Translate To'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeMiniBtn}
                  onPress={() => setLangPickerModal(null)}
                >
                  <X size={16} color={T.slate} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }}>
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected =
                    langPickerModal === 'source'
                      ? sourceLang === lang.code
                      : targetLang === lang.code;

                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.langModalItem,
                        isSelected && styles.langModalItemActive,
                      ]}
                      onPress={() => {
                        HapticsManager.light();
                        if (langPickerModal === 'source') {
                          if (lang.code === targetLang) {
                            setTargetLang(sourceLang);
                          }
                          setSourceLang(lang.code);
                        } else {
                          if (lang.code === sourceLang) {
                            setSourceLang(targetLang);
                          }
                          setTargetLang(lang.code);
                        }
                        setLangPickerModal(null);
                      }}
                    >
                      <Text style={styles.langModalFlag}>{lang.flag}</Text>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text
                          style={[
                            styles.langModalName,
                            isSelected && styles.langModalNameActive,
                          ]}
                        >
                          {lang.name}
                        </Text>
                        <Text style={styles.langModalSub}>{lang.nativeName}</Text>
                      </View>
                      {isSelected && <Check size={17} color={T.violetDark} strokeWidth={2.6} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableOpacity>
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
  quickPairsWrapper: {
    marginBottom: 10,
  },
  quickPairsScroll: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 8,
  },
  quickPairChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slateLine,
  },
  quickPairChipActive: {
    backgroundColor: T.violetSoft,
    borderColor: T.slate,
  },
  quickPairText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  quickPairTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_700Bold',
  },
  langSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.white,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 12,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: T.cream,
    maxWidth: '42%',
  },
  langFlag: {
    fontSize: 16,
  },
  langNameText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  swapBtnCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.violet,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popMd,
  },
  textInput: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    minHeight: 68,
    textAlignVertical: 'top',
  },
  inputActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  inputSpeakerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 'auto',
  },
  roundToolBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  micBtnActive: {
    backgroundColor: T.pink,
  },
  translateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  translateBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },

  // Result Card
  resultCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  actionIconActive: {
    backgroundColor: T.violet,
  },
  speedBadge: {
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  speedBadgeText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 11,
    color: T.slate,
  },
  translatedMainText: {
    fontSize: 20,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 8,
    lineHeight: 26,
  },
  sourceBox: {
    backgroundColor: T.cream,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: T.slateLine,
    marginBottom: 8,
  },
  sourceLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  sourceText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  pronunciationSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
  divider: {
    height: 1,
    backgroundColor: T.slateLine,
    marginVertical: 14,
  },
  inlinePracticeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.cream,
    height: 44,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 8,
  },
  inlinePracticeBtnRecording: {
    backgroundColor: T.violet,
  },
  inlinePracticeBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  feedbackContainer: {
    marginTop: 12,
    backgroundColor: T.cream,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  listeningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listeningText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    flex: 1,
  },
  scoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  scoreNum: {
    fontSize: 15,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  scoreDetail: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 1,
  },

  // Camera Section
  cameraActionCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popMd,
  },
  cameraIconTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCardTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 12,
  },
  cameraCardSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  cameraBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  primaryCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  primaryCameraBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: '#FFFFFF',
  },
  secondaryCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.cream,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  secondaryCameraBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  ocrPreviewCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popSm,
  },
  ocrPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  closeMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.cream,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ocrImageWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: T.slateLine,
    marginBottom: 10,
  },
  ocrImage: {
    width: '100%',
    height: 160,
  },
  ocrLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  ocrLoadingText: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  ocrResultBox: {
    backgroundColor: T.cream,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  ocrResultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  ocrResultRegion: {
    fontSize: 11,
    fontFamily: 'Outfit_700Bold',
    color: T.slateSubtle,
    flex: 1,
  },
  ocrNetworkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
    gap: 4,
  },
  ocrNetworkBadgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  ocrExtractedText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    lineHeight: 20,
  },
  ocrTranslationBox: {
    backgroundColor: T.white,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: T.slateLine,
  },
  ocrTranslationLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_700Bold',
    color: T.violetDark,
    letterSpacing: 0.6,
  },
  ocrAudioBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: T.yellowSoft,
    borderWidth: 1,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ocrTranslatedText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 2,
  },

  // Saved Phrases
  emptyBox: {
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: T.mintSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    textAlign: 'center',
    marginTop: 3,
    lineHeight: 18,
  },
  savedCard: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 10,
    alignItems: 'center',
    ...TravelTheme.shadows.popSm,
  },
  savedPhraseText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  savedTranslation: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  savedPronunciation: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
  },
  savedActions: {
    flexDirection: 'row',
    gap: 8,
  },
  savedIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },

  // Language Picker Bottom Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.45)',
    justifyContent: 'flex-end',
  },
  langPickerContainer: {
    backgroundColor: T.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: T.slate,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: T.slateLine,
    alignSelf: 'center',
    marginBottom: 10,
  },
  langPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: T.slateLine,
  },
  langPickerTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  langModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 6,
    backgroundColor: T.cream,
  },
  langModalItemActive: {
    backgroundColor: T.violetSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  langModalFlag: {
    fontSize: 21,
  },
  langModalName: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
    color: T.slate,
  },
  langModalNameActive: {
    fontFamily: 'Outfit_700Bold',
  },
  langModalSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
});
