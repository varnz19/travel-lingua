import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  Car,
  Map,
  MessageSquare,
  Plane,
  ShoppingBag,
  Sparkles,
  Star,
  Stethoscope,
  Trophy,
  Utensils,
} from 'lucide-react-native';
import React, { useContext, useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ProfileContext } from '../../../context/ProfileContext';
import { Scenario, simulationService } from '../../../services/simulationService';
import { TravelTheme } from '../../../constants/TravelTheme';
import { AnimatedPressable } from '../../../components/AnimatedPressable';
import { GeometricCanvas, StickerBadge } from '../../../components/GeometricShapes';

const T = TravelTheme.colors;
const CONFETTI_TILES = [T.yellowSoft, T.pinkSoft, T.mintSoft, T.violetSoft];

const DIFFICULTY_STYLES: Record<string, { bg: string; label: string }> = {
  beginner: { bg: T.mint, label: 'BEGINNER' },
  easy: { bg: T.mint, label: 'EASY' },
  intermediate: { bg: T.yellow, label: 'INTERMEDIATE' },
  hard: { bg: T.pink, label: 'HARD' },
  advanced: { bg: T.pink, label: 'ADVANCED' },
};

const getScenarioIcon = (key: string, size: number, color: string) => {
  const props = { size, color, strokeWidth: 2.4 };
  switch (key) {
    case 'restaurant':
      return <Utensils {...props} />;
    case 'taxi':
      return <Car {...props} />;
    case 'hotel':
      return <Bed {...props} />;
    case 'shopping':
      return <ShoppingBag {...props} />;
    case 'airport':
      return <Plane {...props} />;
    case 'emergency':
      return <Stethoscope {...props} />;
    case 'directions':
      return <Map {...props} />;
    default:
      return <MessageSquare {...props} />;
  }
};

export default function SimulateScreen() {
  const router = useRouter();
  const { simulationsCompleted } = useContext(ProfileContext);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);

  useEffect(() => {
    simulationService.getScenarios().then(setScenarios);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.push('/(tabs)' as any)}
            >
              <ArrowLeft size={16} color={T.slate} strokeWidth={2.6} />
              <Text style={styles.backText}>Home</Text>
            </TouchableOpacity>
            <StickerBadge
              label="AI ROLEPLAY LAB"
              bg={T.pink}
              tilt={1.5}
              icon={<Sparkles size={11} color={T.slate} strokeWidth={2.5} />}
            />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Travel Conversations</Text>
            <Text style={styles.subtitle}>
              Practice interactive dialogue for real-world travel situations
            </Text>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: T.yellowSoft }]}>
              <View style={[styles.statIconDot, { backgroundColor: T.yellow }]}>
                <Trophy size={16} color={T.slate} strokeWidth={2.5} />
              </View>
              <Text style={styles.statNumber}>{simulationsCompleted}</Text>
              <Text style={styles.statLabel}>COMPLETED</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: T.mintSoft }]}>
              <View style={[styles.statIconDot, { backgroundColor: T.mint }]}>
                <Star size={16} color={T.slate} strokeWidth={2.5} />
              </View>
              <Text style={styles.statNumber}>100%</Text>
              <Text style={styles.statLabel}>FLUENCY GOAL</Text>
            </View>
          </View>

          <Text style={styles.sectionHeader}>Situations & Dialogues</Text>
          {scenarios.map((sc, idx) => {
            const diff =
              DIFFICULTY_STYLES[sc.difficulty.toLowerCase()] || DIFFICULTY_STYLES.easy;
            const tileBg = CONFETTI_TILES[idx % 4];
            return (
              <AnimatedPressable
                key={sc.key}
                style={styles.scenarioCard}
                onPress={() => router.push(`/(tabs)/simulate/chat?type=${sc.key}` as any)}
              >
                <View style={[styles.iconCircle, { backgroundColor: tileBg }]}>
                  {getScenarioIcon(sc.key, 22, T.slate)}
                </View>
                <View style={styles.scenarioDetails}>
                  <Text style={styles.scenarioTitle}>{sc.title}</Text>
                  <Text style={styles.scenarioDesc} numberOfLines={2}>
                    Interactive branching dialog • +{sc.points} XP
                  </Text>
                  <View style={[styles.diffBadge, { backgroundColor: diff.bg }]}>
                    <Text style={styles.diffText}>{diff.label}</Text>
                  </View>
                </View>
                <View style={styles.goCircle}>
                  <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.8} />
                </View>
              </AnimatedPressable>
            );
          })}
        </ScrollView>
      </GeometricCanvas>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: T.cream },
  container: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 120 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.slate,
    gap: 5,
    ...TravelTheme.shadows.popSm,
  },
  backText: {
    fontSize: 12,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  header: { marginBottom: 18 },
  title: {
    fontSize: 26,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 22,
  },
  statBox: {
    flex: 1,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    gap: 4,
    ...TravelTheme.shadows.popMd,
  },
  statIconDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statNumber: {
    fontSize: 22,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  statLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slateSubtle,
    letterSpacing: 0.7,
  },
  sectionHeader: {
    fontSize: 18,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    marginBottom: 12,
  },
  scenarioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 2,
    borderColor: T.slate,
    marginBottom: 12,
    ...TravelTheme.shadows.popMd,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: T.slate,
  },
  scenarioDetails: {
    flex: 1,
    paddingHorizontal: 12,
  },
  scenarioTitle: {
    fontSize: 15.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scenarioDesc: {
    fontSize: 11.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 2,
  },
  diffBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  diffText: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: 0.6,
  },
  goCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: T.violet,
    borderWidth: 2,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
