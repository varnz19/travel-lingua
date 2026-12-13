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
import { GeometricCanvas } from '../../../components/GeometricShapes';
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
          {/* Mobile Chat Top Bar */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                ttsService.stop();
                router.back();
              }}
              style={styles.backBtn}
            >
              <ArrowLeft size={18} color={T.slate} strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {scenarioName}
              </Text>
              <Text style={styles.headerSub}>Dialogue Practice</Text>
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
              <Volume2 size={17} color={T.slate} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>

          {/* Chat messages */}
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
                <View style={styles.endedIconTile}>
                  <Sparkles size={24} color={T.slate} strokeWidth={2.4} />
                </View>
                <Text style={styles.endedTitle}>Dialogue Complete!</Text>
                <Text style={styles.endedSubtitle}>
                  You earned +{accumulatedXp} XP practicing this scenario.
                </Text>
                <AnimatedPressable style={styles.closeBtn} onPress={() => router.back()}>
                  <Text style={styles.closeBtnText}>Back to Scenarios</Text>
                </AnimatedPressable>
              </View>
            )}
          </ScrollView>

          {/* Suggested Responses */}
          {!simulationEnded &&
            currentNode &&
            currentNode.options &&
            currentNode.options.length > 0 && (
              <View style={styles.choicesPanel}>
                <Text style={styles.choicesLabel}>SUGGESTED REPLIES</Text>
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

          {/* Message Input Bar */}
          {!simulationEnded && (
            <View style={styles.footer}>
              <TextInput
                style={styles.input}
                placeholder="Message..."
                placeholderTextColor={T.slateMuted}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={handleSendCustom}
              />
              <AnimatedPressable style={styles.sendBtn} onPress={handleSendCustom}>
                <Send size={15} color="#FFFFFF" strokeWidth={2.5} />
              </AnimatedPressable>
            </View>
          )}
        </View>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: T.white },
  container: { flex: 1, backgroundColor: T.cream },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 6 : 12,
    paddingBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: T.slate,
    backgroundColor: T.white,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  headerSub: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
  },
  ttsHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatArea: { flex: 1, padding: 16 },
  bubble: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginBottom: 10,
    maxWidth: '82%',
    borderWidth: 1.5,
    borderColor: T.slate,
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
  bubbleTextUser: { color: '#FFFFFF', fontFamily: 'PlusJakartaSans_600SemiBold' },
  choicesPanel: {
    padding: 14,
    backgroundColor: T.white,
    borderTopWidth: 1.5,
    borderTopColor: T.slate,
  },
  choicesLabel: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: T.cream,
    borderWidth: 1.5,
    borderColor: T.slate,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 7,
  },
  choiceText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    flex: 1,
    marginRight: 8,
  },
  xpPill: {
    backgroundColor: T.mintSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
  },
  choiceXp: {
    fontSize: 10,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  footer: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: T.white,
    borderTopWidth: 1,
    borderTopColor: T.slateLine,
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: T.cream,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 13.5,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slate,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  sendBtn: {
    backgroundColor: T.violet,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endedCard: {
    backgroundColor: T.white,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: T.slate,
    padding: 20,
    alignItems: 'center',
    marginTop: 14,
    ...TravelTheme.shadows.popMd,
  },
  endedIconTile: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: T.yellowSoft,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  endedTitle: {
    fontSize: 19,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 4,
  },
  endedSubtitle: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 14,
  },
  closeBtn: {
    backgroundColor: T.violet,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    paddingVertical: 10,
    paddingHorizontal: 20,
    ...TravelTheme.shadows.button,
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: 'Outfit_700Bold',
  },
});
