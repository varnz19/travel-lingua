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
  Stethoscope,
  Utensils,
} from 'lucide-react-native';
import { ProfileContext } from '../../../context/ProfileContext';
import { Scenario, simulationService } from '../../../services/simulationService';
import { TravelTheme } from '../../../constants/TravelTheme';
import { AnimatedPressable } from '../../../components/AnimatedPressable';
import {
  GeometricBadgeTile,
  GeometricCanvas,
  StickerBadge,
} from '../../../components/GeometricShapes';

const T = TravelTheme.colors;

const DIFFICULTY_STYLES: Record<string, { bg: string; label: string }> = {
  beginner: { bg: T.mint, label: 'BEGINNER' },
  easy: { bg: T.mint, label: 'EASY' },
  intermediate: { bg: T.yellow, label: 'INTERMEDIATE' },
  hard: { bg: T.pink, label: 'ADVANCED' },
  advanced: { bg: T.pink, label: 'ADVANCED' },
};

const getScenarioIcon = (key: string, size: number, color: string) => {
  const props = { size, color, strokeWidth: 2.5 };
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
  const { simulationsCompleted = 0, learningLanguage = 'Japanese' } =
    useContext(ProfileContext);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);

  useEffect(() => {
    simulationService.getScenarios(learningLanguage).then(setScenarios);
  }, [learningLanguage]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <GeometricCanvas>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.topRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.push('/(tabs)' as any)}
            >
              <ArrowLeft size={15} color={T.slate} strokeWidth={2.6} />
              <Text style={styles.backText}>Home</Text>
            </TouchableOpacity>

            <StickerBadge
              label={`${simulationsCompleted} COMPLETED`}
              bg={T.yellow}
              tilt={1}
            />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Roleplay Dialogues</Text>
            <Text style={styles.subtitle}>
              Branching real-world conversations for{' '}
              {learningLanguage === 'Hindi' ? 'Indian' : 'Japanese'} counters,
              taxis, and hotels.
            </Text>
          </View>

          <View style={{ gap: 12 }}>
            {scenarios.map((sc, idx) => {
              const diff =
                DIFFICULTY_STYLES[sc.difficulty.toLowerCase()] ||
                DIFFICULTY_STYLES.easy;
              return (
                <AnimatedPressable
                  key={sc.key}
                  style={styles.scenarioCard}
                  onPress={() =>
                    router.push(`/(tabs)/simulate/chat?type=${sc.key}` as any)
                  }
                >
                  <GeometricBadgeTile index={idx} size={50}>
                    {getScenarioIcon(sc.key, 21, T.slate)}
                  </GeometricBadgeTile>
                  <View style={styles.scenarioDetails}>
                    <View style={styles.titleRow}>
                      <Text style={styles.scenarioTitle}>{sc.title}</Text>
                      <View style={[styles.diffPill, { backgroundColor: diff.bg }]}>
                        <Text style={styles.diffText}>{diff.label}</Text>
                      </View>
                    </View>
                    <Text style={styles.scenarioDesc}>
                      Interactive conversation · +{sc.points} XP
                    </Text>
                  </View>
                  <View style={styles.goDot}>
                    <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.8} />
                  </View>
                </AnimatedPressable>
              );
            })}
          </View>
        </ScrollView>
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
    paddingTop: Platform.OS === 'ios' ? 12 : 20,
    paddingBottom: 118,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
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
  backText: {
    fontSize: 12.5,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  header: {
    marginBottom: 18,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: T.slateSubtle,
    marginTop: 3,
    lineHeight: 19,
  },
  scenarioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: T.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 2,
    borderColor: T.slate,
    ...TravelTheme.shadows.popMd,
  },
  scenarioDetails: {
    flex: 1,
    paddingHorizontal: 13,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  scenarioTitle: {
    fontSize: 16,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  diffPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: T.slate,
  },
  diffText: {
    fontSize: 9,
    fontFamily: 'Outfit_800ExtraBold',
    color: T.slate,
  },
  scenarioDesc: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: T.slateSubtle,
    marginTop: 3,
  },
  goDot: {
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
