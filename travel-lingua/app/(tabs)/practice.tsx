import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  ArrowRightLeft,
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  Copy,
  ImageIcon,
  Mic,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { ProfileContext } from '../../context/ProfileContext';
import { TravelTheme } from '../../constants/TravelTheme';
import { translatorService } from '../../services/translatorService';
import { ocrService, OCRImageMeta, OCRResult } from '../../services/ocrService';
import { ttsService } from '../../services/ttsService';
import { sttService } from '../../services/sttService';
import { scorePronunciationAccuracy } from '../../services/pronunciationScorer';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import {
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../components/GeometricShapes';
import { HapticsManager } from '../../utils/HapticsManager';
import { pickWebMediaFile, useDeviceMedia } from '../../utils/deviceMedia';

const T = TravelTheme.colors;

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
];

const QUICK_PAIRS = [
  { src: 'ja', tgt: 'en', label: '🇯🇵 JP → 🇺🇸 EN' },
  { src: 'en', tgt: 'ja', label: '🇺🇸 EN → 🇯🇵 JP' },
  { src: 'hi', tgt: 'en', label: '🇮🇳 HI → 🇺🇸 EN' },
  { src: 'en', tgt: 'hi', label: '🇺🇸 EN → 🇮🇳 HI' },
  { src: 'en', tgt: 'es', label: '🇺🇸 EN → 🇪🇸 ES' },
  { src: 'en', tgt: 'fr', label: '🇺🇸 EN → 🇫🇷 FR' },
];

export default function TranslateScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const {
    learningLanguage = 'Japanese',
    addSavedPhrase,
    savedPhrases = [],
    deleteSavedPhrase,
    recordPracticeResult,
  } = useContext(ProfileContext);

  const preferredLangCode =
    String(learningLanguage).toLowerCase() === 'hindi' ? 'hi' : 'ja';

  const [activeSegment, setActiveSegment] = useState<'text' | 'camera' | 'saved'>(
    params.mode === 'camera' ? 'camera' : 'text'
  );

  useEffect(() => {
    if (params.mode === 'camera') {
      setActiveSegment('camera');
    }
  }, [params.mode]);

  const [sourceLang, setSourceLang] = useState<string>(preferredLangCode);
  const [targetLang, setTargetLang] = useState<string>('en');

  useEffect(() => {
    setSourceLang(preferredLangCode);
    setTargetLang('en');
  }, [preferredLangCode]);
  const [langPickerModal, setLangPickerModal] = useState<'source' | 'target' | null>(
    null
  );

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(0.88);
  const [isDictating, setIsDictating] = useState(false);

  const [isPracticing, setIsPracticing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [accuracyScore, setAccuracyScore] = useState<number | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string>('');
  const [lastSpokenText, setLastSpokenText] = useState<string>('');

  const [ocrImageUri, setOcrImageUri] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  const deviceMedia = useDeviceMedia();
  const [webcamModalVisible, setWebcamModalVisible] = useState(false);
  const [webcamFacing, setWebcamFacing] = useState<'environment' | 'user'>('environment');
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const webcamVideoRef = useRef<any>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);
  const resultFadeAnim = useRef(new Animated.Value(0)).current;
  const ocrFadeAnim = useRef(new Animated.Value(0)).current;
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleSpeechRate = () => {
    HapticsManager.light();
    setSpeechRate((prev) => (prev === 0.88 ? 1.0 : prev === 1.0 ? 0.72 : 0.88));
  };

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
    HapticsManager.light();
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
            toValue: 1.08,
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
          duration: 220,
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
      duration: 800,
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
        duration: 220,
        useNativeDriver: true,
      }).start();
    } catch (_e) {
      setTranslatedText(`[${targetLang.toUpperCase()}] ${inputText}`);
      setPronunciation('');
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

    HapticsManager.light();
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

    const targetText =
      translatedText ||
      inputText ||
      (targetLang === 'hi' ? 'Dhanyavaad' : 'Arigatou gozaimasu');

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
        setPracticeFeedback('No speech detected. Speak clearly into your microphone.');
        setLastSpokenText('');
        animateScoreReveal(0);
      },
      onEnd: () => {
        setIsRecording(false);
      },
    });
  };

  const stopWebcamStream = () => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((track) => track.stop());
      webcamStreamRef.current = null;
    }
  };

  useEffect(() => {
    if (!webcamModalVisible || Platform.OS !== 'web') {
      stopWebcamStream();
      return;
    }

    let cancelled = false;
    const startWebcam = async () => {
      setWebcamError(null);
      stopWebcamStream();
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: webcamFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          });
        } catch (_e) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        webcamStreamRef.current = stream;
        if (webcamVideoRef.current) {
          webcamVideoRef.current.srcObject = stream;
          webcamVideoRef.current.play?.().catch(() => {});
        }
      } catch (err: any) {
        if (!cancelled) {
          setWebcamError(
            err?.message || 'Camera access denied. You can upload an image file instead.'
          );
        }
      }
    };

    startWebcam();
    return () => {
      cancelled = true;
      stopWebcamStream();
    };
  }, [webcamModalVisible, webcamFacing]);

  const handleCaptureWebcamFrame = () => {
    if (Platform.OS !== 'web' || !webcamVideoRef.current) return;
    const videoEl = webcamVideoRef.current as HTMLVideoElement;
    const width = videoEl.videoWidth || 1280;
    const height = videoEl.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const objectUrl = URL.createObjectURL(blob);
        stopWebcamStream();
        setWebcamModalVisible(false);
        processOCRImage(objectUrl, {
          mimeType: 'image/jpeg',
          fileName: 'webcam_scan.jpg',
          file: blob,
        });
      },
      'image/jpeg',
      0.9
    );
  };

  const handleUploadAudioFile = async () => {
    if (Platform.OS !== 'web') return;
    HapticsManager.light();
    const picked = await pickWebMediaFile({
      accept: deviceMedia.acceptedAudioMime,
    });
    if (!picked) return;

    setUploadingAudio(true);
    try {
      const res = await sttService.transcribeAudioFile(
        picked.file,
        sourceLang,
        picked.file.name
      );
      if (res?.text) {
        setInputText(res.text);
        HapticsManager.success();
      } else {
        Alert.alert('No Speech Detected', 'Could not detect clear speech in this audio clip.');
      }
    } catch (e: any) {
      Alert.alert('Audio Upload Failed', e?.message || 'Could not transcribe audio file.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleTakePhoto = async () => {
    HapticsManager.medium();

    if (Platform.OS === 'web' && deviceMedia.usesHtmlCaptureInput) {
      const picked = await pickWebMediaFile({
        accept: deviceMedia.acceptedImageMime,
        capture: 'environment',
      });
      if (picked) {
        processOCRImage(picked.objectUrl, {
          mimeType: picked.file.type,
          fileName: picked.file.name,
          file: picked.file,
        });
      }
      return;
    }

    if (Platform.OS === 'web' && deviceMedia.usesWebcamModal) {
      setWebcamModalVisible(true);
      return;
    }

    if (Platform.OS === 'web') {
      await handlePickFromLibrary();
      return;
    }

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Camera access is required on this device.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      processOCRImage(asset.uri, {
        mimeType: asset.mimeType,
        fileName: asset.fileName,
      });
    }
  };

  const handlePickFromLibrary = async () => {
    HapticsManager.medium();

    if (Platform.OS === 'web') {
      const picked = await pickWebMediaFile({
        accept: deviceMedia.acceptedImageMime,
      });
      if (picked) {
        processOCRImage(picked.objectUrl, {
          mimeType: picked.file.type,
          fileName: picked.file.name,
          file: picked.file,
        });
      }
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Photo library access is required on this device.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      processOCRImage(asset.uri, {
        mimeType: asset.mimeType,
        fileName: asset.fileName,
      });
    }
  };

  const processOCRImage = async (uri: string, meta?: OCRImageMeta) => {
    setOcrImageUri(uri);
    setOcrLoading(true);
    setOcrResult(null);

    ocrFadeAnim.setValue(0);
    Animated.timing(ocrFadeAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();

    try {
      const result = await ocrService.extractTextFromImage(uri, meta);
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
          const detected = (result.detectedLanguage as any) || preferredLangCode;
          const translationRes = await translatorService.translate(
            result.extractedText,
            detected,
            targetLang === detected ? 'en' : targetLang
          );
          setTranslatedText(translationRes.translatedText);
          setPronunciation(translationRes.pronunciation || '');
          setIsSaved(false);
          resultFadeAnim.setValue(0);
          Animated.timing(resultFadeAnim, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }).start();
        }
      } catch (_e) {
        setTranslatedText(result.extractedText);
        resultFadeAnim.setValue(1);
      } finally {
        setLoading(false);
      }
    } catch (e: any) {
      Alert.alert('Scan Failed', e?.message || 'Could not extract readable text.');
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
            <Text style={styles.headerTitle}>Translate</Text>
            <Text style={styles.headerSub}>
              Live voice, text & sign camera lens
            </Text>
          </View>

          <View style={styles.segmentedTrack}>
            {(
              [
                { id: 'text', label: 'Text & Voice', bg: T.yellow },
                { id: 'camera', label: 'Sign Lens', bg: T.pink },
                { id: 'saved', label: `Saved (${savedPhrases.length})`, bg: T.mint },
              ] as const
            ).map((seg) => {
              const active = activeSegment === seg.id;
              return (
                <TouchableOpacity
                  key={seg.id}
                  style={[
                    styles.segmentItem,
                    active && [styles.segmentItemActive, { backgroundColor: seg.bg }],
                  ]}
                  onPress={() => {
                    HapticsManager.light();
                    setActiveSegment(seg.id);
                  }}
                >
                  <Text
                    style={[styles.segmentLabel, active && styles.segmentLabelActive]}
                  >
                    {seg.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── TEXT & VOICE TRANSLATOR ── */}
          {activeSegment === 'text' && (
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickPairsScroll}
                style={{ marginBottom: 14 }}
              >
                {QUICK_PAIRS.map((pair, idx) => {
                  const isActive = sourceLang === pair.src && targetLang === pair.tgt;
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.quickChip, isActive && styles.quickChipActive]}
                      onPress={() => {
                        HapticsManager.light();
                        setSourceLang(pair.src);
                        setTargetLang(pair.tgt);
                      }}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          isActive && styles.quickChipTextActive,
                        ]}
                      >
                        {pair.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.langRow}>
                <TouchableOpacity
                  style={[styles.langPill, { backgroundColor: T.violetSoft }]}
                  onPress={() => {
                    HapticsManager.light();
                    setLangPickerModal('source');
                  }}
                >
                  <Text style={styles.langFlag}>{getLangObj(sourceLang).flag}</Text>
                  <Text style={styles.langName} numberOfLines={1}>
                    {getLangObj(sourceLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slate} strokeWidth={2.5} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.swapCircle}
                  onPress={swapLanguageDirection}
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
                  <Text style={styles.langName} numberOfLines={1}>
                    {getLangObj(targetLang).name}
                  </Text>
                  <ChevronDown size={14} color={T.slate} strokeWidth={2.5} />
                </TouchableOpacity>
              </View>

              <View style={styles.editorCard}>
                <TextInput
                  style={styles.textInput}
                  placeholder={
                    isDictating
                      ? `Listening in ${getLangObj(sourceLang).name}...`
                      : sourceLang === 'ja'
                      ? 'Type Japanese or romaji (e.g. すみません, Eki wa doko desu ka)...'
                      : sourceLang === 'hi'
                      ? 'Type Hindi or Hinglish (e.g. नमस्ते, Yah kitne ka hai)...'
                      : `Type ${getLangObj(sourceLang).name} text...`
                  }
                  placeholderTextColor={isDictating ? T.violetDark : T.slateMuted}
                  value={inputText}
                  onChangeText={setInputText}
                  multiline
                />

                {inputText.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearInputBtn}
                    onPress={() => {
                      setInputText('');
                      setTranslatedText('');
                      setPronunciation('');
                    }}
                  >
                    <X size={14} color={T.slate} strokeWidth={2.5} />
                  </TouchableOpacity>
                )}

                <View style={styles.editorToolbar}>
                  <View style={styles.toolbarLeft}>
                    {inputText.trim() ? (
                      <TouchableOpacity
                        style={[styles.toolCircleBtn, { backgroundColor: T.yellow }]}
                        onPress={() => handleToggleSpeak(inputText, sourceLang)}
                      >
                        <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      style={[
                        styles.toolCircleBtn,
                        { backgroundColor: isDictating ? T.pink : T.pinkSoft },
                      ]}
                      onPress={handleToggleDictation}
                    >
                      <Mic size={16} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>

                    {Platform.OS === 'web' && (
                      <TouchableOpacity
                        style={[styles.toolCircleBtn, { backgroundColor: T.mintSoft }]}
                        onPress={handleUploadAudioFile}
                        disabled={uploadingAudio}
                      >
                        {uploadingAudio ? (
                          <ActivityIndicator size="small" color={T.slate} />
                        ) : (
                          <Upload size={15} color={T.slate} strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={[styles.toolCircleBtn, { backgroundColor: T.yellowSoft }]}
                      onPress={() => setActiveSegment('camera')}
                    >
                      <Camera size={16} color={T.slate} strokeWidth={2.5} />
                    </TouchableOpacity>
                  </View>

                  <AnimatedPressable
                    style={styles.translatePrimaryBtn}
                    onPress={handleTranslate}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.translatePrimaryText}>Translate</Text>
                    )}
                  </AnimatedPressable>
                </View>
              </View>

              {translatedText ? (
                <Animated.View style={[styles.outputCard, { opacity: resultFadeAnim }]}>
                  <View style={styles.outputHeader}>
                    <StickerBadge
                      label={getLangObj(targetLang).name.toUpperCase()}
                      bg={T.mint}
                      tilt={-1}
                    />

                    <View style={styles.outputActions}>
                      <TouchableOpacity
                        style={styles.rateChip}
                        onPress={toggleSpeechRate}
                      >
                        <Text style={styles.rateChipText}>{speechRate}x</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.miniCircleBtn,
                          { backgroundColor: isPlayingAudio ? T.violet : T.yellow },
                        ]}
                        onPress={() => handleToggleSpeak(translatedText, targetLang)}
                      >
                        {isPlayingAudio ? (
                          <VolumeX size={15} color="#FFFFFF" strokeWidth={2.5} />
                        ) : (
                          <Volume2 size={15} color={T.slate} strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.miniCircleBtn}
                        onPress={() => handleCopy(translatedText)}
                      >
                        <Copy size={14} color={T.slate} strokeWidth={2.4} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.miniCircleBtn,
                          isSaved && { backgroundColor: T.pink },
                        ]}
                        onPress={handleBookmark}
                      >
                        <Bookmark
                          size={14}
                          color={T.slate}
                          fill={isSaved ? T.slate : 'none'}
                          strokeWidth={2.4}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.outputMainText}>{translatedText}</Text>

                  {pronunciation ? (
                    <Text style={styles.outputPronunciation}>{pronunciation}</Text>
                  ) : null}

                  <View style={styles.practiceDivider} />

                  <Animated.View
                    style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}
                  >
                    <AnimatedPressable
                      style={[
                        styles.pronounceBarBtn,
                        isRecording && { backgroundColor: T.pink },
                      ]}
                      onPress={startInlinePractice}
                      disabled={isRecording}
                    >
                      <Mic size={16} color={T.slate} strokeWidth={2.5} />
                      <Text style={styles.pronounceBarText}>
                        {isRecording ? 'Listening...' : 'Practice Pronouncing'}
                      </Text>
                    </AnimatedPressable>
                  </Animated.View>

                  {isPracticing && !isRecording && accuracyScore !== null && (
                    <View style={styles.inlineScoreRow}>
                      <View
                        style={[
                          styles.inlineScoreBadge,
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
                        <Text style={styles.inlineScoreVal}>{displayScore}%</Text>
                      </View>
                      <View style={{ flex: 1, paddingLeft: 12 }}>
                        <Text style={styles.inlineScoreTitle}>
                          {displayScore >= 85
                            ? 'Clear pronunciation'
                            : displayScore >= 65
                            ? 'Good attempt'
                            : 'Try speaking a bit slower'}
                        </Text>
                        {practiceFeedback ? (
                          <Text style={styles.inlineScoreSub}>{practiceFeedback}</Text>
                        ) : null}
                        {lastSpokenText ? (
                          <Text style={styles.inlineHeard}>Heard: "{lastSpokenText}"</Text>
                        ) : null}
                      </View>
                    </View>
                  )}
                </Animated.View>
              ) : null}
            </View>
          )}

          {/* ── CAMERA & SIGN SCANNER ── */}
          {activeSegment === 'camera' && (
            <View>
              <View style={styles.scannerCard}>
                <StickerBadge
                  label={`${deviceMedia.deviceLabel} · ${deviceMedia.acceptedImageFormatsLabel}`}
                  bg={T.mintSoft}
                  tilt={-1}
                  style={{ alignSelf: 'center', marginBottom: 16 }}
                />

                <GeometricBadgeTile index={2} size={60}>
                  <Camera size={26} color={T.slate} strokeWidth={2.5} />
                </GeometricBadgeTile>

                <Text style={styles.scannerTitle}>Sign & Menu Lens</Text>
                <Text style={styles.scannerSub}>
                  {deviceMedia.isDesktopWeb
                    ? `Capture live from your webcam or choose ${deviceMedia.acceptedImageFormatsLabel} files to extract and translate text.`
                    : `Snap street signs, transit boards, or menus (${deviceMedia.acceptedImageFormatsLabel}) for instant translation.`}
                </Text>

                <View style={styles.scannerBtnsRow}>
                  <AnimatedPressable
                    style={styles.scannerPrimaryBtn}
                    onPress={handleTakePhoto}
                  >
                    <Camera size={16} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={styles.scannerPrimaryText}>
                      {deviceMedia.cameraButtonLabel}
                    </Text>
                  </AnimatedPressable>

                  <AnimatedPressable
                    style={styles.scannerSecondaryBtn}
                    onPress={handlePickFromLibrary}
                  >
                    <ImageIcon size={16} color={T.slate} strokeWidth={2.5} />
                    <Text style={styles.scannerSecondaryText}>
                      {deviceMedia.libraryButtonLabel}
                    </Text>
                  </AnimatedPressable>
                </View>
              </View>

              {ocrImageUri && (
                <Animated.View style={[styles.ocrCard, { opacity: ocrFadeAnim }]}>
                  <View style={styles.ocrHeader}>
                    <StickerBadge label="SCANNED SIGN" bg={T.yellow} tilt={-1} />
                    <TouchableOpacity
                      style={styles.miniCircleBtn}
                      onPress={dismissOCRPreview}
                    >
                      <X size={15} color={T.slate} strokeWidth={2.6} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.ocrImgFrame}>
                    <Image
                      source={{ uri: ocrImageUri }}
                      style={styles.ocrPreviewImg}
                      resizeMode="cover"
                    />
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
                    <View style={styles.ocrResultBody}>
                      <Text style={styles.ocrMetaLine}>
                        {ocrResult.regionDescription} · {ocrResult.confidence}% confidence
                      </Text>
                      <Text style={styles.ocrExtractedText}>
                        {ocrResult.extractedText}
                      </Text>

                      {translatedText ? (
                        <View style={styles.ocrTranslatedBox}>
                          <View style={styles.ocrTranslatedTop}>
                            <Text style={styles.ocrTransLang}>
                              {getLangObj(targetLang).name.toUpperCase()}
                            </Text>
                            <TouchableOpacity
                              style={[styles.miniCircleBtn, { backgroundColor: T.yellow }]}
                              onPress={() => handleToggleSpeak(translatedText, targetLang)}
                            >
                              <Volume2 size={14} color={T.slate} strokeWidth={2.5} />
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

          {/* ── SAVED PHRASES ── */}
          {activeSegment === 'saved' && (
            <View>
              {savedPhrases.length === 0 ? (
                <View style={styles.emptyCard}>
                  <GeometricBadgeTile index={1} size={56}>
                    <Bookmark size={24} color={T.slate} strokeWidth={2.4} />
                  </GeometricBadgeTile>
                  <Text style={styles.emptyTitle}>No saved phrases yet</Text>
                  <Text style={styles.emptySub}>
                    Bookmark key translations to keep them accessible offline anytime.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 11 }}>
                  {savedPhrases.map((item: any) => (
                    <View key={item.id} style={styles.savedRowCard}>
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={styles.savedOriginal}>{item.phrase}</Text>
                        <Text style={styles.savedTranslated}>{item.translation}</Text>
                        {item.pronunciation ? (
                          <Text style={styles.savedPhonetic}>{item.pronunciation}</Text>
                        ) : null}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 7 }}>
                        <TouchableOpacity
                          style={[styles.miniCircleBtn, { backgroundColor: T.yellow }]}
                          onPress={() => handleToggleSpeak(item.phrase)}
                        >
                          <Volume2 size={14} color={T.slate} strokeWidth={2.5} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.miniCircleBtn, { backgroundColor: T.coralSoft }]}
                          onPress={() => {
                            HapticsManager.light();
                            deleteSavedPhrase(item.id);
                          }}
                        >
                          <Trash2 size={14} color={T.slate} strokeWidth={2.4} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* ── Language Picker Modal ── */}
        <Modal
          visible={langPickerModal !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLangPickerModal(null)}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setLangPickerModal(null)}
          >
            <View style={styles.pickerDialog}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>
                  {langPickerModal === 'source' ? 'Translate from' : 'Translate to'}
                </Text>
                <TouchableOpacity
                  style={[styles.miniCircleBtn, { backgroundColor: T.yellow }]}
                  onPress={() => setLangPickerModal(null)}
                >
                  <X size={15} color={T.slate} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 360 }}>
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isSelected =
                    langPickerModal === 'source'
                      ? sourceLang === lang.code
                      : targetLang === lang.code;

                  return (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.pickerRow,
                        isSelected && styles.pickerRowActive,
                      ]}
                      onPress={() => {
                        HapticsManager.light();
                        if (langPickerModal === 'source') {
                          if (lang.code === targetLang) setTargetLang(sourceLang);
                          setSourceLang(lang.code);
                        } else {
                          if (lang.code === sourceLang) setSourceLang(targetLang);
                          setTargetLang(lang.code);
                        }
                        setLangPickerModal(null);
                      }}
                    >
                      <Text style={{ fontSize: 20 }}>{lang.flag}</Text>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.pickerLangName}>{lang.name}</Text>
                        <Text style={styles.pickerLangNative}>{lang.nativeName}</Text>
                      </View>
                      {isSelected && (
                        <Check size={17} color={T.slate} strokeWidth={2.8} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* ── Desktop Live Webcam Modal ── */}
        {Platform.OS === 'web' && (
          <Modal
            visible={webcamModalVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setWebcamModalVisible(false)}
          >
            <View style={styles.modalBackdrop}>
              <View style={styles.webcamDialog}>
                <View style={styles.pickerHeader}>
                  <Text style={styles.pickerTitle}>Live Webcam Lens</Text>
                  <TouchableOpacity
                    style={[styles.miniCircleBtn, { backgroundColor: T.yellow }]}
                    onPress={() => setWebcamModalVisible(false)}
                  >
                    <X size={15} color={T.slate} strokeWidth={2.6} />
                  </TouchableOpacity>
                </View>

                {webcamError ? (
                  <View style={{ paddingVertical: 18, alignItems: 'center' }}>
                    <Text style={styles.emptySub}>{webcamError}</Text>
                    <AnimatedPressable
                      style={[styles.scannerSecondaryBtn, { marginTop: 14 }]}
                      onPress={() => {
                        setWebcamModalVisible(false);
                        handlePickFromLibrary();
                      }}
                    >
                      <ImageIcon size={16} color={T.slate} strokeWidth={2.5} />
                      <Text style={styles.scannerSecondaryText}>
                        {deviceMedia.libraryButtonLabel}
                      </Text>
                    </AnimatedPressable>
                  </View>
                ) : (
                  <>
                    <View style={styles.webcamVideoBox}>
                      {React.createElement('video', {
                        ref: (el: any) => {
                          webcamVideoRef.current = el;
                          if (
                            el &&
                            webcamStreamRef.current &&
                            el.srcObject !== webcamStreamRef.current
                          ) {
                            el.srcObject = webcamStreamRef.current;
                            el.play?.().catch(() => {});
                          }
                        },
                        autoPlay: true,
                        playsInline: true,
                        muted: true,
                        style: {
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        },
                      })}
                    </View>

                    <View style={styles.scannerBtnsRow}>
                      <AnimatedPressable
                        style={styles.scannerSecondaryBtn}
                        onPress={() =>
                          setWebcamFacing((prev) =>
                            prev === 'environment' ? 'user' : 'environment'
                          )
                        }
                      >
                        <RefreshCw size={15} color={T.slate} strokeWidth={2.5} />
                        <Text style={styles.scannerSecondaryText}>Flip</Text>
                      </AnimatedPressable>

                      <AnimatedPressable
                        style={styles.scannerPrimaryBtn}
                        onPress={handleCaptureWebcamFrame}
                      >
                        <Camera size={16} color="#FFFFFF" strokeWidth={2.5} />
                        <Text style={styles.scannerPrimaryText}>Capture & Scan</Text>
                      </AnimatedPressable>
                    </View>
                  </>
                )}
              </View>
            </View>
          </Modal>
        )}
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
  quickPairsScroll: {
    gap: 8,
  },
  quickChip: {
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
  },
  quickChipActive: {
    backgroundColor: T.yellow,
    ...TravelTheme.shadows.popXs,
  },
  quickChipText: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
  },
  quickChipTextActive: {
    color: T.slate,
    fontFamily: 'Outfit_800ExtraBold',
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  langPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.popXs,
  },
  langFlag: {
    fontSize: 17,
  },
  langName: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  swapCircle: {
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
  editorCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    position: 'relative',
    ...TravelTheme.shadows.popMd,
  },
  textInput: {
    minHeight: 104,
    fontSize: 16.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    textAlignVertical: 'top',
    paddingRight: 28,
    lineHeight: 24,
  },
  clearInputBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: T.slateSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#E2E8F0',
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  translatePrimaryBtn: {
    backgroundColor: T.violet,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.button,
  },
  translatePrimaryText: {
    fontSize: 14,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  outputCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  outputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  outputActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateChip: {
    backgroundColor: T.slateSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  rateChipText: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  miniCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.white,
    borderWidth: 1.8,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outputMainText: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    lineHeight: 30,
  },
  outputPronunciation: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.violetDark,
    marginTop: 6,
  },
  practiceDivider: {
    height: 1.5,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  pronounceBarBtn: {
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
  pronounceBarText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  inlineScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: T.slateSoft,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  inlineScoreBadge: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  inlineScoreVal: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  inlineScoreTitle: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  inlineScoreSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 1,
  },
  inlineHeard: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.violetDark,
    marginTop: 3,
  },
  scannerCard: {
    backgroundColor: T.white,
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 16,
    ...TravelTheme.shadows.popMd,
  },
  scannerTitle: {
    fontSize: 21,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 14,
  },
  scannerSub: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  scannerBtnsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    width: '100%',
  },
  scannerPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.violet,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 7,
    ...TravelTheme.shadows.button,
  },
  scannerPrimaryText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: '#FFFFFF',
  },
  scannerSecondaryBtn: {
    flex: 1,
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
  scannerSecondaryText: {
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  ocrCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  ocrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ocrImgFrame: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 12,
  },
  ocrPreviewImg: {
    width: '100%',
    height: 176,
  },
  ocrLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  ocrLoadingText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  ocrResultBody: {
    backgroundColor: T.slateSoft,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  ocrMetaLine: {
    fontSize: 11,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateMuted,
    marginBottom: 4,
  },
  ocrExtractedText: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  ocrTranslatedBox: {
    backgroundColor: T.white,
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    borderWidth: 1.8,
    borderColor: T.slate,
  },
  ocrTranslatedTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  ocrTransLang: {
    fontSize: 10,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.violetDark,
    letterSpacing: 0.7,
  },
  ocrTranslatedText: {
    fontSize: 15.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
  },
  emptyCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 14,
  },
  emptySub: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
  savedRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
  },
  savedOriginal: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  savedTranslated: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slateSubtle,
    marginTop: 2,
  },
  savedPhonetic: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerDialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: T.white,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: T.slate,
    padding: 18,
    ...TravelTheme.shadows.popLg,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
  },
  pickerTitle: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 5,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  pickerRowActive: {
    backgroundColor: T.yellow,
    borderColor: T.slate,
  },
  pickerLangName: {
    fontSize: 14.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  pickerLangNative: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
  },
  webcamDialog: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: T.white,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: T.slate,
    padding: 18,
    ...TravelTheme.shadows.popLg,
  },
  webcamVideoBox: {
    width: '100%',
    height: 260,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: T.slate,
    backgroundColor: T.slate,
  },
});
