import React, { useState, useRef, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Volume2, Send, Sparkles } from 'lucide-react-native';
import { ttsService } from '../../../services/ttsService';
import { simulationService, DialogueNode } from '../../../services/simulationService';
import { ProfileContext } from '../../../context/ProfileContext';
import { TravelTheme } from '../../../constants/TravelTheme';
import { AnimatedPressable } from '../../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge } from '../../../components/GeometricShapes';
import { getApiBaseUrl } from '../../../services/apiConfig';

const T = TravelTheme.colors;

export default function SimulationChat() {
  const { type } = useLocalSearchParams();
  const router = useRouter();
  const { speechSpeed, completeSimulation } = useContext(ProfileContext);

  const [scenarioName, setScenarioName] = useState('Simulation');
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
      const data = await simulationService.getScenario(scenarioKey);
      if (data) {
        setScenarioName(data.title);
        setNodes(data.nodes);
        const startNode = data.nodes[data.startNode];
        setChat([{ sender: 'bot', text: startNode.text }]);
        ttsService.speak(startNode.text, { language: 'ja', rate: speechSpeed || 1.0 });
      }
    };
    fetchScenario();
  }, [type]);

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
      ttsService.speak(nextNode.text, { language: 'ja', rate: speechSpeed || 1.0 });
    } else {
      updatedChat.push({
        sender: 'bot',
        text: 'Wonderful! We have successfully finished our dialogue practice.',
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
    let botReplyText = `Hai! I understand: "${textVal}". Arigatou gozaimasu!`;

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
    ttsService.speak(botReplyText, { language: 'ja', rate: speechSpeed || 1.0 });
  };

  const handleReplayTts = (text: string) => {
    ttsService.speak(text, { language: 'ja', rate: speechSpeed || 1.0 });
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
              style={styles.backBtn}
            >
              <ArrowLeft size={18} color={T.slate} strokeWidth={2.6} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {scenarioName}
              </Text>
              <Text style={styles.headerSub}>Interactive Roleplay</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (chat.length > 0) {
                  const lastBotMsg = [...chat].reverse().find((m) => m.sender === 'bot');
                  if (lastBotMsg) handleReplayTts(lastBotMsg.text);
                }
              }}
              style={styles.ttsHeaderBtn}
            >
              <Volume2 size={18} color={T.slate} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={{ paddingBottom: 28 }}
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
                <View style={styles.endedIconTile}>
                  <Sparkles size={26} color={T.slate} strokeWidth={2.5} />
                </View>
                <Text style={styles.endedTitle}>Dialogue Complete!</Text>
                <Text style={styles.endedSubtitle}>
                  You earned +{accumulatedXp} XP. Great job practicing this travel scenario!
                </Text>
                <AnimatedPressable style={styles.closeBtn} onPress={() => router.back()}>
                  <Text style={styles.closeBtnText}>Back to Situations</Text>
                </AnimatedPressable>
              </View>
            )}
          </ScrollView>

          {!simulationEnded &&
            currentNode &&
            currentNode.options &&
            currentNode.options.length > 0 && (
              <View style={styles.choicesPanel}>
                <View style={{ marginBottom: 8 }}>
                  <StickerBadge label="SUGGESTED RESPONSES" bg={T.yellow} tilt={-1} />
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
                    <View style={styles.xpPill}>
                      <Text style={styles.choiceXp}>+{opt.xp || 10} XP</Text>
                    </View>
                  </AnimatedPressable>
                ))}
              </View>
            )}

          {!simulationEnded && (
            <View style={styles.footer}>
              <TextInput
                style={styles.input}
                placeholder="Type reply in Japanese or English..."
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
  safeContainer: { flex: 1, backgroundColor: T.cream },
  container: { flex: 1, paddingBottom: 82 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 8 : 14,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: T.slate,
    backgroundColor: T.white,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  headerSub: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateMuted,
  },
  ttsHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: T.mint,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  chatArea: { flex: 1, padding: 16 },
  bubble: {
    padding: 14,
    borderRadius: 22,
    marginBottom: 12,
    maxWidth: '82%',
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popSm,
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
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTextBot: { color: T.slate, fontFamily: 'PlusJakartaSans_600SemiBold' },
  bubbleTextUser: { color: '#FFFFFF', fontFamily: 'PlusJakartaSans_700Bold' },
  choicesPanel: {
    padding: 14,
    backgroundColor: T.white,
    borderTopWidth: 2,
    borderTopColor: T.slate,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.cream,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 12,
    borderRadius: 18,
    marginBottom: 8,
    ...TravelTheme.shadows.popSm,
  },
  choiceText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: T.slate,
    flex: 1,
    marginRight: 8,
  },
  xpPill: {
    backgroundColor: T.mint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  choiceXp: {
    fontSize: 10.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  footer: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: T.white,
    borderTopWidth: 2,
    borderTopColor: T.slate,
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: T.cream,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    borderWidth: 2,
    borderColor: T.slate,
  },
  sendBtn: {
    backgroundColor: T.pink,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    ...TravelTheme.shadows.popSm,
  },
  endedCard: {
    backgroundColor: T.white,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 22,
    alignItems: 'center',
    marginTop: 16,
    ...TravelTheme.shadows.popMd,
  },
  endedIconTile: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: T.yellow,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    transform: [{ rotate: '-3deg' }],
    ...TravelTheme.shadows.popSm,
  },
  endedTitle: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 4,
  },
  endedSubtitle: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  closeBtn: {
    backgroundColor: T.violet,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    paddingVertical: 11,
    paddingHorizontal: 22,
    ...TravelTheme.shadows.button,
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: 'Outfit_800ExtraBold',
  },
});
