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
            toValue: 1.12,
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
      duration: 1000,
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
          <View style={styles.header}>
            <StickerBadge
              label="REAL-TIME AI STUDIO"
              bg={T.violetSoft}
              tilt={-1.5}
              icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
            />
            <Text style={styles.headerTitle}>Live Translator</Text>
            <Text style={styles.headerSub}>
              Multi-language voice, text & camera menu OCR
            </Text>
          </View>

          <View style={styles.segmentContainer}>
            {[
              { id: 'text', label: 'Voice & Text', bg: T.yellow },
              { id: 'camera', label: 'Sign Scanner', bg: T.pink },
              { id: 'saved', label: `Saved (${savedPhrases.length})`, bg: T.mint },
            ].map((seg) => {
              const active = activeSegment === seg.id;
              return (
                <TouchableOpacity
                  key={seg.id}
                  style={[
                    styles.segmentBtn,
                    active && [styles.segmentBtnActive, { backgroundColor: seg.bg }],
                  ]}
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

          {activeSegment === 'text' && (
            <View>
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

              <View style={styles.langSelectorRow}>
                <TouchableOpacity
                  style={[styles.langPill, { backgroundColor: T.violetSoft }]}
                  onPress={() => {
                    HapticsManager.light();
                    setLangPickerModal('source');
                  }}
                >
                  <Text style={styles.langFlag}>{getLangObj(sourceLang).flag}</Text>
                  <Text style={styles.langNameText} numberOfLines={1}>
                    {getLangObj(sourceLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slate} strokeWidth={2.5} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.swapBtnCircle}
                  onPress={swapLanguageDirection}
                  activeOpacity={0.75}
                >
                  <ArrowRightLeft size={15} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.langPill, { backgroundColor: T.mintSoft }]}
                  onPress={() => {
                    HapticsManager.light();
                    setLangPickerModal('target');
                  }}
                >
                  <Text style={styles.langFlag}>{getLangObj(targetLang).flag}</Text>
                  <Text style={styles.langNameText} numberOfLines={1}>
                    {getLangObj(targetLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slate} strokeWidth={2.5} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputCard}>
                <View style={styles.inputCardStrip} />
                <TextInput
                  style={styles.textInput}
                  placeholder={
                    isDictating
                      ? `🎙️ Listening... Speak now in ${getLangObj(sourceLang).name}...`
                      : sourceLang === 'ja'
                      ? 'Enter Japanese text or romaji (e.g. すみません, Konnichiwa, Eki wa doko desu ka?)...'
                      : `Enter ${getLangObj(sourceLang).name} text...`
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
                      <Volume2 size={17} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>
                  ) : null}

                  <AnimatedPressable
                    style={[styles.roundToolBtn, { backgroundColor: T.pinkSoft }, isDictating && styles.micBtnActive]}
                    onPress={handleToggleDictation}
                  >
                    <Mic
                      size={18}
                      color={isDictating ? '#FFFFFF' : T.slate}
                      strokeWidth={2.4}
                    />
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={[styles.roundToolBtn, { backgroundColor: T.yellowSoft }]}
                    onPress={() => setActiveSegment('camera')}
                  >
                    <Camera size={18} color={T.slate} strokeWidth={2.4} />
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
                        <Sparkles size={15} color="#FFFFFF" strokeWidth={2.5} />
                      </>
                    )}
                  </AnimatedPressable>
                </View>
              </View>

              {translatedText ? (
                <Animated.View style={[styles.resultCard, { opacity: resultFadeAnim }]}>
                  <View style={styles.resultCardStrip} />

                  <View style={styles.resultHeaderRow}>
                    <StickerBadge
                      label={`${getLangObj(targetLang).name.toUpperCase()} OUTPUT`}
                      bg={T.mint}
                      tilt={-1}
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
                          { backgroundColor: T.yellow },
                          isPlayingAudio && styles.actionIconActive,
                        ]}
                        onPress={() => handleToggleSpeak(translatedText, targetLang)}
                      >
                        {isPlayingAudio ? (
                          <VolumeX size={16} color="#FFFFFF" strokeWidth={2.5} />
                        ) : (
                          <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionIcon}
                        onPress={() => handleCopy(translatedText)}
                      >
                        <Copy size={15} color={T.slate} strokeWidth={2.4} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.actionIcon,
                          isSaved && { backgroundColor: T.pink },
                        ]}
                        onPress={handleBookmark}
                      >
                        <Bookmark
                          size={15}
                          color={T.slate}
                          fill={isSaved ? T.slate : 'none'}
                          strokeWidth={2.4}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.translatedMainText}>{translatedText}</Text>

                  {inputText ? (
                    <View style={[styles.sourceBox, isPlayingAudio && styles.sourceBoxActive]}>
                      <Text style={styles.sourceLabel}>
                        {getLangObj(sourceLang).name.toUpperCase()} ORIGINAL
                      </Text>
                      <Text style={styles.sourceText}>{inputText}</Text>
                    </View>
                  ) : null}

                  {pronunciation ? (
                    <View style={styles.romajiBadge}>
                      <Text style={styles.pronunciationSub}>🗣️ {pronunciation}</Text>
                    </View>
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
                      <Mic size={18} color={isRecording ? '#FFFFFF' : T.slate} strokeWidth={2.5} />
                      <Text
                        style={[
                          styles.inlinePracticeBtnText,
                          isRecording && { color: '#FFFFFF' },
                        ]}
                      >
                        {isRecording ? 'Listening... Speak now' : 'Practice Pronouncing'}
                      </Text>
                    </AnimatedPressable>
                  </Animated.View>

                  {isPracticing && (
                    <View style={styles.feedbackContainer}>
                      {isRecording ? (
                        <View style={styles.listeningBox}>
                          <ActivityIndicator size="small" color={T.violet} />
                          <Text style={styles.listeningText}>
                            Analyzing pronunciation against native speech model...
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
                                    : T.coral,
                              },
                            ]}
                          >
                            <Text style={styles.scoreNum}>{displayScore}%</Text>
                            <Text style={styles.scoreSub}>ACCURACY</Text>
                          </View>
                          <View style={{ flex: 1, paddingLeft: 12 }}>
                            <Text style={styles.scoreTitle}>
                              {displayScore >= 90
                                ? '🌟 Excellent Native Accent!'
                                : displayScore >= 75
                                ? '👍 Good Pronunciation!'
                                : displayScore >= 50
                                ? '⚠️ Needs More Practice'
                                : '❌ Pronunciation Unrecognized'}
                            </Text>
                            {practiceFeedback ? (
                              <Text style={styles.scoreDetail}>{practiceFeedback}</Text>
                            ) : null}
                            {lastSpokenText ? (
                              <Text
                                style={[
                                  styles.scoreDetail,
                                  {
                                    marginTop: 4,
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

          {activeSegment === 'camera' && (
            <View>
              <View style={styles.cameraActionCard}>
                <View style={styles.cameraIconTile}>
                  <Camera size={30} color={T.slate} strokeWidth={2.4} />
                </View>
                <Text style={styles.cameraCardTitle}>Sign & Menu Scanner</Text>
                <Text style={styles.cameraCardSub}>
                  Snap street signs, subway maps, or restaurant menus to extract text and
                  translate instantly.
                </Text>

                <View style={styles.cameraBtnRow}>
                  <AnimatedPressable style={styles.primaryCameraBtn} onPress={handleTakePhoto}>
                    <Camera size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={styles.primaryCameraBtnText}>Take Photo</Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={styles.secondaryCameraBtn}
                    onPress={handlePickFromLibrary}
                  >
                    <ImageIcon size={16} color={T.slate} strokeWidth={2.5} />
                    <Text style={styles.secondaryCameraBtnText}>Upload Image</Text>
                  </AnimatedPressable>
                </View>
              </View>

              {ocrImageUri && (
                <Animated.View style={[styles.ocrPreviewCard, { opacity: ocrFadeAnim }]}>
                  <View style={styles.ocrPreviewHeader}>
                    <StickerBadge
                      label="SCANNED IMAGE"
                      bg={T.yellow}
                      tilt={-1}
                      icon={<Camera size={11} color={T.slate} strokeWidth={2.5} />}
                    />
                    <TouchableOpacity style={styles.closeMiniBtn} onPress={dismissOCRPreview}>
                      <X size={15} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.ocrImageWrapper}>
                    <Image
                      source={{ uri: ocrImageUri }}
                      style={styles.ocrImage}
                      resizeMode="cover"
                    />
                    <View style={styles.ocrHighlightOverlay}>
                      <View style={styles.ocrHighlightBorder} />
                    </View>
                  </View>

                  {ocrLoading && (
                    <View style={styles.ocrLoadingRow}>
                      <ActivityIndicator size="small" color={T.violet} />
                      <Text style={styles.ocrLoadingText}>
                        Extracting and translating text...
                      </Text>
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
                              ? { backgroundColor: T.yellow }
                              : { backgroundColor: T.mint },
                          ]}
                        >
                          {ocrResult.requiresNetwork ? (
                            <Wifi size={11} color={T.slate} strokeWidth={2.5} />
                          ) : (
                            <WifiOff size={11} color={T.slate} strokeWidth={2.5} />
                          )}
                          <Text style={styles.ocrNetworkBadgeText}>
                            {ocrResult.requiresNetwork ? 'Cloud Scan' : 'Offline Scan'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.ocrExtractedText}>
                        {getLangObj(ocrResult.detectedLanguage || 'ja').flag}{' '}
                        {ocrResult.extractedText}
                      </Text>
                      <Text style={styles.ocrConfidence}>
                        {ocrResult.confidence}% confidence • {ocrResult.method}
                      </Text>

                      {translatedText ? (
                        <View style={styles.ocrTranslationBox}>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 6,
                            }}
                          >
                            <Text style={styles.ocrTranslationLabel}>
                              {getLangObj(targetLang).name.toUpperCase()} TRANSLATION
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <TouchableOpacity
                                style={styles.speedBadgeSmall}
                                onPress={toggleSpeechRate}
                              >
                                <Text style={styles.speedBadgeTextSmall}>{speechRate}x</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.ocrAudioBtn}
                                onPress={() => handleToggleSpeak(translatedText, targetLang)}
                              >
                                <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                              </TouchableOpacity>
                            </View>
                          </View>
                          <Text style={styles.ocrTranslatedText}>{translatedText}</Text>
                          {pronunciation ? (
                            <Text style={styles.ocrPronunciationText}>🗣️ {pronunciation}</Text>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  )}
                </Animated.View>
              )}
            </View>
          )}

          {activeSegment === 'saved' && (
            <View>
              {savedPhrases.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <Bookmark size={28} color={T.slate} strokeWidth={2.4} />
                  </View>
                  <Text style={styles.emptyTitle}>No Bookmarked Phrases</Text>
                  <Text style={styles.emptySub}>
                    Save key translations during Live Practice to access them offline anytime.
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
                        style={[styles.savedIconBtn, { backgroundColor: T.yellow }]}
                        onPress={() => handleToggleSpeak(item.phrase)}
                      >
                        <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.savedIconBtn, { backgroundColor: T.coralSoft }]}
                        onPress={() => {
                          HapticsManager.light();
                          deleteSavedPhrase(item.id);
                        }}
                      >
                        <Trash2 size={15} color={T.slate} strokeWidth={2.5} />
                      </TouchableOpacity>
                    </View>
                  </AnimatedPressable>
                ))
              )}
            </View>
          )}
        </ScrollView>

        <Modal
          visible={langPickerModal !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLangPickerModal(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setLangPickerModal(null)}
          >
            <View style={styles.langPickerContainer}>
              <View style={styles.langPickerHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.globeBadge}>
                    <Globe size={16} color={T.slate} strokeWidth={2.5} />
                  </View>
                  <Text style={styles.langPickerTitle}>
                    {langPickerModal === 'source' ? 'Source Language' : 'Target Language'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeMiniBtn}
                  onPress={() => setLangPickerModal(null)}
                >
                  <X size={16} color={T.slate} strokeWidth={2.6} />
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
                      {isSelected && (
                        <View style={styles.checkCircle}>
                          <Check size={14} color={T.slate} strokeWidth={3} />
                        </View>
                      )}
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
    paddingTop: Platform.OS === 'ios' ? 14 : 22,
    paddingBottom: 118,
  },
  header: {
    marginBottom: 16,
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
    borderWidth: 2,
    borderColor: T.slate,
  },
  segmentText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  segmentTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  quickPairsWrapper: {
    marginBottom: 12,
  },
  quickPairsScroll: {
    gap: 8,
    paddingVertical: 3,
    paddingRight: 8,
  },
  quickPairChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
  },
  quickPairChipActive: {
    backgroundColor: T.yellow,
    ...TravelTheme.shadows.popSm,
  },
  quickPairText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
  },
  quickPairTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  langSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.white,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popMd,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    maxWidth: '42%',
  },
  langFlag: {
    fontSize: 16,
  },
  langNameText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  swapBtnCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.pink,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  inputCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    paddingTop: 22,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popMd,
  },
  inputCardStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: T.violet,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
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
    backgroundColor: T.mint,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 'auto',
    ...TravelTheme.shadows.popSm,
  },
  roundToolBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  micBtnActive: {
    backgroundColor: T.violet,
  },
  translateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 18,
    height: 42,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  translateBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  resultCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 18,
    paddingTop: 24,
    borderWidth: 2,
    borderColor: T.slate,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popLg,
  },
  resultCardStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: T.mint,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.slate,
  },
  actionIconActive: {
    backgroundColor: T.violet,
  },
  speedBadge: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: T.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  speedBadgeText: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 11,
    color: T.slate,
  },
  speedBadgeSmall: {
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: T.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  speedBadgeTextSmall: {
    fontFamily: 'Outfit_800ExtraBold',
    fontSize: 10.5,
    color: T.slate,
  },
  translatedMainText: {
    fontSize: 21,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 10,
    lineHeight: 27,
  },
  sourceBox: {
    backgroundColor: T.yellowSoft,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 8,
  },
  sourceBoxActive: {
    backgroundColor: T.violetSoft,
  },
  sourceLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  sourceText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    lineHeight: 19,
  },
  romajiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  pronunciationSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
  },
  divider: {
    height: 2,
    backgroundColor: T.slateSoft,
    marginVertical: 14,
  },
  inlinePracticeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.pink,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 8,
    ...TravelTheme.shadows.button,
  },
  inlinePracticeBtnRecording: {
    backgroundColor: T.violet,
  },
  inlinePracticeBtnText: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  feedbackContainer: {
    marginTop: 14,
    backgroundColor: T.cream,
    borderRadius: 18,
    padding: 12,
    borderWidth: 2,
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
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
  },
  scoreNum: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreSub: {
    fontSize: 8,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scoreDetail: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  cameraActionCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popMd,
  },
  cameraIconTile: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: T.pink,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    ...TravelTheme.shadows.popSm,
  },
  cameraCardTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 14,
  },
  cameraCardSub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  cameraBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  primaryCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.violet,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 6,
    ...TravelTheme.shadows.button,
  },
  primaryCameraBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  secondaryCameraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.yellow,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    gap: 6,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.button,
  },
  secondaryCameraBtnText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  ocrPreviewCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 14,
    ...TravelTheme.shadows.popMd,
  },
  ocrPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  closeMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ocrImageWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
    position: 'relative',
    marginBottom: 12,
  },
  ocrImage: {
    width: '100%',
    height: 170,
  },
  ocrHighlightOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  ocrHighlightBorder: {
    width: '85%',
    height: '70%',
    borderWidth: 2.5,
    borderColor: T.yellow,
    borderRadius: 12,
    borderStyle: 'dashed',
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
    borderRadius: 18,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
  },
  ocrResultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ocrResultRegion: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateSubtle,
    flex: 1,
  },
  ocrNetworkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 4,
  },
  ocrNetworkBadgeText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  ocrExtractedText: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    lineHeight: 21,
    marginBottom: 4,
  },
  ocrConfidence: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  ocrTranslationBox: {
    backgroundColor: T.white,
    borderRadius: 14,
    padding: 10,
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  ocrTranslationLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.7,
  },
  ocrAudioBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: T.yellow,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ocrTranslatedText: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginTop: 2,
  },
  ocrPronunciationText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 30,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: T.mint,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  savedCard: {
    flexDirection: 'row',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 10,
    alignItems: 'center',
    ...TravelTheme.shadows.popMd,
  },
  savedPhraseText: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  savedTranslation: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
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
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  langPickerContainer: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: T.cream,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: T.slate,
    padding: 18,
    ...TravelTheme.shadows.popLg,
  },
  langPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  globeBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPickerTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  langModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 6,
    backgroundColor: T.white,
    borderWidth: 1.5,
    borderColor: T.slateLine,
  },
  langModalItemActive: {
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  langModalFlag: {
    fontSize: 22,
  },
  langModalName: {
    fontSize: 14,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  langModalNameActive: {
    fontFamily: 'Outfit_800ExtraBold',
  },
  langModalSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.mint,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
