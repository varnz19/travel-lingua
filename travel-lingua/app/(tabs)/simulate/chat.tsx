import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Award, Send, Volume2 } from 'lucide-react-native';
import { ttsService } from '../../../services/ttsService';
import { DialogueNode, simulationService } from '../../../services/simulationService';
import { ProfileContext } from '../../../context/ProfileContext';
import { TravelTheme } from '../../../constants/TravelTheme';
import { AnimatedPressable } from '../../../components/AnimatedPressable';
import {
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../../components/GeometricShapes';
import { getApiBaseUrl } from '../../../services/apiConfig';

const T = TravelTheme.colors;

export default function SimulationChat() {
  const { type } = useLocalSearchParams();
  const router = useRouter();
  const {
    speechSpeed,
    learningLanguage = 'Japanese',
    completeSimulation,
  } = useContext(ProfileContext);

  const langCode = String(learningLanguage).toLowerCase() === 'hindi' ? 'hi' : 'ja';

  const [scenarioName, setScenarioName] = useState('Conversation');
  const [nodes, setNodes] = useState<Record<string, DialogueNode>>({});
  const [currentNodeKey, setCurrentNodeKey] = useState('start');
  const [chat, setChat] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [simulationEnded, setSimulationEnded] = useState(false);
  const [accumulatedXp, setAccumulatedXp] = useState(0);

  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    return () => {
      ttsService.stop();
    };
  }, []);

  useEffect(() => {
    const fetchScenario = async () => {
      const scenarioKey = typeof type === 'string' ? type : 'restaurant';
      const data = await simulationService.getScenario(scenarioKey, langCode);
      if (data) {
        setScenarioName(data.title);
        setNodes(data.nodes);
        const startNode = data.nodes[data.startNode];
        setChat([{ sender: 'bot', text: startNode.text }]);
        ttsService.speak(startNode.text, { language: langCode, rate: speechSpeed || 1.0 });
      }
    };
    fetchScenario();
  }, [type, langCode]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [chat]);

  const handleSelectOption = (
    textVal: string,
    nextNodeKey: string | null,
    xpEarned: number
  ) => {
    const nextXp = accumulatedXp + xpEarned;
    setAccumulatedXp(nextXp);

    const updatedChat = [...chat, { sender: 'user', text: textVal }];

    if (nextNodeKey && nodes[nextNodeKey]) {
      const nextNode = nodes[nextNodeKey];
      updatedChat.push({ sender: 'bot', text: nextNode.text });
      setChat(updatedChat);
      setCurrentNodeKey(nextNodeKey);
      ttsService.speak(nextNode.text, { language: langCode, rate: speechSpeed || 1.0 });
    } else {
      updatedChat.push({
        sender: 'bot',
        text: 'Nicely handled! We have completed this travel dialogue.',
      });
      setChat(updatedChat);
      setSimulationEnded(true);
      const scenarioKey = typeof type === 'string' ? type : 'restaurant';
      completeSimulation(scenarioKey, nextXp);
    }
  };

  const handleSendCustom = async () => {
    if (!input.trim()) return;
    const textVal = input.trim();
    setInput('');

    const updatedChat = [...chat, { sender: 'user', text: textVal }];
    setChat(updatedChat);

    const scenarioKey = typeof type === 'string' ? type : 'restaurant';
    let botReplyText =
      langCode === 'hi'
        ? `Theek hai, samajh gaya: "${textVal}". Bahut dhanyavaad!`
        : `Hai, understood: "${textVal}". Arigatou gozaimasu!`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/v1/roleplay/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario_id: scenarioKey,
          message: textVal,
          conversation_history: updatedChat.map((m) => `${m.sender}: ${m.text}`),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.reply) {
          botReplyText = data.reply;
        }
      }
    } catch (_err) {}

    setChat([...updatedChat, { sender: 'bot', text: botReplyText }]);
    ttsService.speak(botReplyText, { language: langCode, rate: speechSpeed || 1.0 });
  };

  const handleReplayTts = (text: string) => {
    ttsService.speak(text, { language: langCode, rate: speechSpeed || 1.0 });
  };

  const currentNode = nodes[currentNodeKey];

  return (
    <SafeAreaView style={styles.safeContainer}>
      <GeometricCanvas>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                ttsService.stop();
                router.back();
              }}
              style={[styles.circleBtn, { backgroundColor: T.yellow }]}
            >
              <ArrowLeft size={17} color={T.slate} strokeWidth={2.6} />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {scenarioName}
              </Text>
              <Text style={styles.headerSub}>Interactive Dialogue</Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                if (chat.length > 0) {
                  const lastBotMsg = [...chat].reverse().find((m) => m.sender === 'bot');
                  if (lastBotMsg) handleReplayTts(lastBotMsg.text);
                }
              }}
              style={[styles.circleBtn, { backgroundColor: T.mint }]}
            >
              <Volume2 size={16} color={T.slate} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            {chat.map((msg, idx) => {
              const isBot = msg.sender === 'bot';
              return (
                <View
                  key={idx}
                  style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      isBot ? styles.bubbleTextBot : styles.bubbleTextUser,
                    ]}
                  >
                    {msg.text}
                  </Text>
                </View>
              );
            })}

            {simulationEnded && (
              <View style={styles.endedCard}>
                <GeometricBadgeTile index={0} size={56}>
                  <Award size={26} color={T.slate} strokeWidth={2.5} />
                </GeometricBadgeTile>
                <Text style={styles.endedTitle}>Dialogue Complete!</Text>
                <Text style={styles.endedSubtitle}>
                  Earned +{accumulatedXp} XP practicing this situation.
                </Text>
                <AnimatedPressable style={styles.doneBtn} onPress={() => router.back()}>
                  <Text style={styles.doneBtnText}>Back to Dialogues →</Text>
                </AnimatedPressable>
              </View>
            )}
          </ScrollView>

          {!simulationEnded &&
            currentNode &&
            currentNode.options &&
            currentNode.options.length > 0 && (
              <View style={styles.choicesPanel}>
                <View style={{ marginBottom: 9 }}>
                  <StickerBadge label="SUGGESTED REPLIES" bg={T.yellow} tilt={-1} />
                </View>
                {currentNode.options.map((opt, i) => (
                  <AnimatedPressable
                    key={i}
                    style={styles.choiceBtn}
                    onPress={() =>
                      handleSelectOption(opt.text, opt.nextNode, opt.xp || 10)
                    }
                  >
                    <Text style={styles.choiceText}>{opt.text}</Text>
                    <View style={styles.xpBadge}>
                      <Text style={styles.xpBadgeText}>+{opt.xp || 10} XP</Text>
                    </View>
                  </AnimatedPressable>
                ))}
              </View>
            )}

          {!simulationEnded && (
            <View style={styles.footer}>
              <TextInput
                style={styles.input}
                placeholder={`Reply in ${
                  langCode === 'hi' ? 'Hindi' : 'Japanese'
                } or English...`}
                placeholderTextColor={T.slateMuted}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={handleSendCustom}
              />
              <AnimatedPressable style={styles.sendBtn} onPress={handleSendCustom}>
                <Send size={16} color="#FFFFFF" strokeWidth={2.5} />
              </AnimatedPressable>
            </View>
          )}
        </View>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: T.white,
  },
  container: {
    flex: 1,
    paddingBottom: 82,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 8 : 14,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
    backgroundColor: T.white,
    gap: 12,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  headerSub: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  chatArea: {
    flex: 1,
    padding: 18,
  },
  bubble: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 11,
    maxWidth: '82%',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popXs,
  },
  bubbleBot: {
    backgroundColor: T.white,
    alignSelf: 'flex-start',
    borderTopLeftRadius: 6,
  },
  bubbleUser: {
    backgroundColor: T.violet,
    alignSelf: 'flex-end',
    borderTopRightRadius: 6,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  bubbleTextBot: {
    color: T.slate,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  bubbleTextUser: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  choicesPanel: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: T.white,
    borderTopWidth: 2,
    borderTopColor: T.slate,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.white,
    borderWidth: 2,
    borderColor: T.slate,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    marginBottom: 8,
    ...TravelTheme.shadows.popXs,
  },
  choiceText: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    flex: 1,
    marginRight: 8,
  },
  xpBadge: {
    backgroundColor: T.mint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  xpBadgeText: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: T.white,
    borderTopWidth: 2,
    borderTopColor: T.slate,
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: T.slateSoft,
    borderRadius: 999,
    paddingHorizontal: 15,
    height: 44,
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    borderWidth: 2,
    borderColor: T.slate,
  },
  sendBtn: {
    backgroundColor: T.violet,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popXs,
  },
  endedCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 24,
    alignItems: 'center',
    marginTop: 14,
    ...TravelTheme.shadows.popMd,
  },
  endedTitle: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginTop: 12,
  },
  endedSubtitle: {
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  doneBtn: {
    backgroundColor: T.violet,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    paddingVertical: 11,
    paddingHorizontal: 22,
    ...TravelTheme.shadows.button,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
  },
});
