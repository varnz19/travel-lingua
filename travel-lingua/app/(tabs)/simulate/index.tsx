import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bed,
  Car,
  ChevronRight,
  Map,
  MessageSquare,
  Plane,
  ShoppingBag,
  Star,
  Stethoscope,
  Trophy,
  Utensils,
} from 'lucide-react-native';
import React, { useContext, useEffect, useState } from 'react';
import {
  Platform,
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
import { GeometricCanvas } from '../../../components/GeometricShapes';

const T = TravelTheme.colors;
const CONFETTI_TILES = [T.yellowSoft, T.pinkSoft, T.mintSoft, T.violetSoft];

const DIFFICULTY_STYLES: Record<string, { bg: string; label: string }> = {
  beginner: { bg: T.mintSoft, label: 'Beginner' },
  easy: { bg: T.mintSoft, label: 'Easy' },
  intermediate: { bg: T.yellowSoft, label: 'Intermediate' },
  hard: { bg: T.pinkSoft, label: 'Hard' },
  advanced: { bg: T.pinkSoft, label: 'Advanced' },
};

const getScenarioIcon = (key: string, size: number, color: string) => {
  const props = { size, color, strokeWidth: 2.3 };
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
          {/* Mobile Top Bar */}
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.push('/(tabs)' as any)}
            >
              <ArrowLeft size={16} color={T.slate} strokeWidth={2.5} />
              <Text style={styles.backText}>Home</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Roleplay</Text>
            <Text style={styles.subtitle}>
              Interactive dialogue practice for real travel situations
            </Text>
          </View>

          {/* Clean White Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <View style={[styles.statIconDot, { backgroundColor: T.yellowSoft }]}>
                <Trophy size={16} color={T.slate} strokeWidth={2.3} />
              </View>
              <Text style={styles.statNumber}>{simulationsCompleted}</Text>
              <Text style={styles.statLabel}>COMPLETED</Text>
            </View>
            <View style={styles.statBox}>
              <View style={[styles.statIconDot, { backgroundColor: T.mintSoft }]}>
                <Star size={16} color={T.slate} strokeWidth={2.3} />
              </View>
              <Text style={styles.statNumber}>100%</Text>
              <Text style={styles.statLabel}>GOAL</Text>
            </View>
          </View>

          {/* Situations List */}
          <Text style={styles.sectionHeader}>Scenarios</Text>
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
                  {getScenarioIcon(sc.key, 20, T.slate)}
                </View>
                <View style={styles.scenarioDetails}>
                  <Text style={styles.scenarioTitle}>{sc.title}</Text>
                  <Text style={styles.scenarioDesc} numberOfLines={1}>
                    Branching dialogue • +{sc.points} XP
                  </Text>
                  <View style={[styles.diffBadge, { backgroundColor: diff.bg }]}>
                    <Text style={styles.diffText}>{diff.label}</Text>
                  </View>
                </View>
                <ChevronRight size={18} color={T.slateMuted} strokeWidth={2.3} />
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
  container: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 10 : 18,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
    gap: 5,
  },
  backText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  header: { marginBottom: 16 },
  title: {
    fontSize: 24,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateMuted,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    gap: 3,
    ...TravelTheme.shadows.popSm,
  },
  statIconDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: T.slate,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statNumber: {
    fontSize: 20,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  statLabel: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slateMuted,
    letterSpacing: 0.6,
  },
  sectionHeader: {
    fontSize: 17,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
    marginBottom: 10,
  },
  scenarioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: T.slate,
    marginBottom: 10,
    ...TravelTheme.shadows.popSm,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  scenarioDetails: {
    flex: 1,
    paddingHorizontal: 12,
  },
  scenarioTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
  scenarioDesc: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 1,
  },
  diffBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: T.slate,
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  diffText: {
    fontSize: 9.5,
    fontFamily: 'Outfit_700Bold',
    color: T.slate,
  },
});
