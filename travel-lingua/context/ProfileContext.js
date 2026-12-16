import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { getApiBaseUrl } from '../services/apiConfig';

export const ProfileContext = createContext();

const STORAGE_KEYS = {
  STATE: '@lang_app_global_state'
};

const DEFAULT_STATE = {
  // Authentication & Session
  isLoggedIn: false,

  // Traveler Credentials & Profile
  phoneNumber: '',
  username: '',
  name: '',
  email: '',
  password: '',
  learningLanguage: 'Japanese',
  speechSpeed: 1.0,
  voiceGender: 'female',
  theme: 'light',
  accentColor: '#8B5CF6',
  notificationsEnabled: true,

  // Trip Planner & Survival Config
  trip: {
    destination: 'Tokyo, Japan',
    departureDate: '2026-08-25',
    duration: '14 days',
    purpose: 'Tourism',
    tripType: 'backpacking',
    isCompleted: false,
  },

  // Offline Downloaded Packs (clean state - no fake downloads)
  downloadedPacks: [],

  // Practice & Mastery Tracking (clean state - zero fake scores)
  practicedPhrases: {},

  // Gamification & Progress (starts fresh from real practice)
  xp: 0,
  level: 1,
  coins: 0,
  streak: 0,
  weeklyStreak: [false, false, false, false, false, false, false],
  lessonsCompleted: 0,
  simulationsCompleted: 0,
  flashcardsLearned: 0,
  pronunciationPractices: 0,

  // Checklist of Daily Goals
  dailyGoals: [
    { id: 'dg1', label: 'Learn 5 phrases', completed: false, type: 'phrases', target: 5, current: 0 },
    { id: 'dg2', label: 'Complete one simulation', completed: false, type: 'simulation' },
    { id: 'dg3', label: 'Practice pronunciation', completed: false, type: 'pronunciation' },
    { id: 'dg4', label: 'Review flashcards', completed: false, type: 'flashcards' }
  ],

  // History & Lists (starts clean - populated dynamically from user action)
  savedPhrases: [],
  favoriteFlashcards: [],
  translationHistory: [],
  recentActivity: [],
  notifications: [],

  // Achievements (tracked live from real user progress)
  achievements: [
    { id: 'ach1', title: 'First Steps', description: 'Start learning your first phrases', icon: 'footsteps', unlocked: false, progress: 0 },
    { id: 'ach2', title: 'Streak Master', description: 'Maintain a 7-day study streak', icon: 'flame', unlocked: false, progress: 0 },
    { id: 'ach3', title: 'Polyglot Guru', description: 'Try switching languages', icon: 'globe', unlocked: false, progress: 0 },
    { id: 'ach4', title: 'Word Wizard', description: 'Save more than 5 custom phrases', icon: 'book', unlocked: false, progress: 0 },
    { id: 'ach5', title: 'Quiz Master', description: 'Score a perfect 100% on a quiz', icon: 'trophy', unlocked: false, progress: 0 },
    { id: 'ach6', title: 'Restaurant Expert', description: 'Complete the Restaurant Simulation', icon: 'restaurant', unlocked: false, progress: 0 },
    { id: 'ach7', title: 'Language Explorer', description: 'Explore phrases in 3 different categories', icon: 'compass', unlocked: false, progress: 0 }
  ]
};

export const ProfileProvider = ({ children }) => {
  const [state, setState] = useState(DEFAULT_STATE);
  const [loading, setLoading] = useState(true);

  // Load state on mount
  useEffect(() => {
    const loadState = async () => {
      try {
        const storedState = await AsyncStorage.getItem(STORAGE_KEYS.STATE);
        let baseState = DEFAULT_STATE;
        if (storedState) {
          const parsed = JSON.parse(storedState);
          baseState = { ...DEFAULT_STATE, ...parsed };
        }

        // Live check active Supabase authentication session
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const userId = session.user.id;
          let profileUpdates = {};
          let savedPhrasesFromDb = baseState.savedPhrases || [];

          try {
            const { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
            if (prof) {
              profileUpdates = {
                username: prof.username || baseState.username,
                name: prof.full_name || baseState.name,
                learningLanguage:
                  prof.target_language === 'ja'
                    ? 'Japanese'
                    : prof.target_language === 'hi'
                    ? 'Hindi'
                    : prof.target_language || baseState.learningLanguage,
              };
            }
          } catch (_pErr) {}

          try {
            const { data: dbPhrases } = await supabase
              .from('saved_phrases')
              .select('*')
              .eq('user_id', userId)
              .order('created_at', { ascending: false });
            if (dbPhrases && dbPhrases.length > 0) {
              savedPhrasesFromDb = dbPhrases.map(p => ({
                id: p.id,
                phrase: p.custom_original_text || 'Saved Phrase',
                translation: p.custom_translated_text || '',
                pronunciation: p.custom_romanized || '',
                notes: p.notes || ''
              }));
            }
          } catch (_phErr) {}

          setState({
            ...baseState,
            ...profileUpdates,
            savedPhrases: savedPhrasesFromDb,
            email: session.user.email || baseState.email,
            isLoggedIn: true
          });
        } else {
          setState({
            ...baseState,
            isLoggedIn: false
          });
        }
      } catch (error) {
        console.error('Error loading App State from AsyncStorage:', error);
      } finally {
        setLoading(false);
      }
    };
    loadState();
  }, []);

  const saveState = async (newState) => {
    try {
      setState(newState);
      await AsyncStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(newState));
    } catch (error) {
      console.error('Error saving state:', error);
    }
  };

  const updateProfile = (profileData) => {
    const newState = {
      ...state,
      name: profileData.name !== undefined ? profileData.name : state.name,
      username: profileData.username !== undefined ? profileData.username : state.username,
      password: profileData.password !== undefined ? profileData.password : state.password,
      learningLanguage: profileData.learningLanguage !== undefined ? profileData.learningLanguage : state.learningLanguage,
      speechSpeed: profileData.speechSpeed !== undefined ? profileData.speechSpeed : state.speechSpeed,
      voiceGender: profileData.voiceGender !== undefined ? profileData.voiceGender : state.voiceGender,
      theme: profileData.theme !== undefined ? profileData.theme : state.theme,
      accentColor: profileData.accentColor !== undefined ? profileData.accentColor : state.accentColor,
      notificationsEnabled: profileData.notificationsEnabled !== undefined ? profileData.notificationsEnabled : state.notificationsEnabled,
    };

    if (profileData.learningLanguage && profileData.learningLanguage !== state.learningLanguage) {
      const currDest = (state.trip?.destination || '').trim();
      if (
        profileData.learningLanguage === 'Hindi' &&
        (!currDest || currDest === 'Tokyo, Japan')
      ) {
        newState.trip = { ...state.trip, destination: 'New Delhi, India' };
      } else if (
        profileData.learningLanguage === 'Japanese' &&
        (!currDest || currDest === 'New Delhi, India')
      ) {
        newState.trip = { ...state.trip, destination: 'Tokyo, Japan' };
      }
      newState.achievements = newState.achievements.map(ach => {
        if (ach.id === 'ach3') {
          return { ...ach, unlocked: true, progress: 100 };
        }
        return ach;
      });
      newState.notifications = [
        { id: Date.now().toString(), title: 'Achievement Unlocked', message: 'You earned the "Polyglot Guru" badge!', read: false, time: 'Just now' },
        ...newState.notifications
      ];
      newState.recentActivity = [
        { id: Date.now().toString(), type: 'badge', title: 'Unlocked Polyglot Guru Badge', time: 'Just now' },
        ...newState.recentActivity
      ];
    }

    saveState(newState);
  };

  const addSavedPhrase = async (phraseText, translationText, pronunciation = '') => {
    const localId = Date.now().toString();
    const newPhrase = {
      id: localId,
      phrase: phraseText,
      translation: translationText,
      language: state.learningLanguage,
      pronunciation
    };

    const updatedPhrases = [newPhrase, ...state.savedPhrases];
    const newState = {
      ...state,
      savedPhrases: updatedPhrases,
      xp: state.xp + 10,
      coins: state.coins + 2
    };

    saveState(newState);

    // Live sync to Supabase saved_phrases table
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        const { data: insertRes, error } = await supabase.from('saved_phrases').insert({
          user_id: session.user.id,
          custom_original_text: phraseText,
          custom_translated_text: translationText,
          custom_romanized: pronunciation,
          notes: 'Saved from Travel Lingua',
          is_favorite: true
        }).select();

        if (insertRes && insertRes[0]?.id) {
          // Update local id to the Supabase UUID
          const dbId = insertRes[0].id;
          saveState({
            ...newState,
            savedPhrases: updatedPhrases.map(p => p.id === localId ? { ...p, id: dbId } : p)
          });
        }
      }
    } catch (e) {
      console.warn('Supabase saved_phrases sync notice:', e);
    }
  };

  const deleteSavedPhrase = async (id) => {
    const updatedPhrases = state.savedPhrases.filter(item => item.id !== id);
    saveState({
      ...state,
      savedPhrases: updatedPhrases
    });

    // Delete from Supabase saved_phrases
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        await supabase.from('saved_phrases').delete().eq('id', id);
      }
    } catch (e) {
      console.warn('Supabase delete saved_phrase notice:', e);
    }
  };

  const updateTrip = (tripData) => {
    saveState({
      ...state,
      trip: {
        ...state.trip,
        ...tripData
      }
    });
  };

  const completeLesson = (categoryKey, xpAwarded = 50, practicedIds = []) => {
    const currentPracticed = { ...(state.practicedPhrases || {}) };
    if (Array.isArray(practicedIds)) {
      practicedIds.forEach((pid) => {
        const existing = currentPracticed[pid] || { attempts: 0, lastScore: 0 };
        currentPracticed[pid] = {
          attempts: existing.attempts + 1,
          lastScore: Math.max(existing.lastScore || 0, 90),
        };
      });
    }

    const totalMastered = Object.keys(currentPracticed).length;
    const todayIdx = (new Date().getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
    const nextWeekly = Array.isArray(state.weeklyStreak)
      ? state.weeklyStreak.map((v, i) => (i === todayIdx ? true : v))
      : [true, false, false, false, false, false, false];
    const nextStreak = Math.max(state.streak || 0, nextWeekly.filter(Boolean).length, 1);

    const nextGoals = (state.dailyGoals || []).map((g) => {
      if (g.type === 'phrases') {
        const nextCurrent = Math.min(g.target || 5, (g.current || 0) + Math.max(1, practicedIds.length));
        return { ...g, current: nextCurrent, completed: nextCurrent >= (g.target || 5) };
      }
      if (g.type === 'flashcards') {
        return { ...g, completed: true };
      }
      return g;
    });

    const newState = {
      ...state,
      practicedPhrases: currentPracticed,
      lessonsCompleted: (state.lessonsCompleted || 0) + 1,
      flashcardsLearned: (state.flashcardsLearned || 0) + Math.max(1, practicedIds.length),
      xp: (state.xp || 0) + xpAwarded,
      level: Math.max(1, Math.floor(((state.xp || 0) + xpAwarded) / 150) + 1),
      coins: (state.coins || 0) + 10,
      streak: nextStreak,
      weeklyStreak: nextWeekly,
      dailyGoals: nextGoals,
      achievements: (state.achievements || []).map((ach) => {
        if (ach.id === 'ach1' && totalMastered > 0) {
          return { ...ach, unlocked: true, progress: 100 };
        }
        return ach;
      }),
    };
    saveState(newState);
  };

  const completeSimulation = (scenarioKey, xpAwarded = 50) => {
    const newState = {
      ...state,
      simulationsCompleted: state.simulationsCompleted + 1,
      xp: state.xp + xpAwarded,
      coins: state.coins + 15
    };
    saveState(newState);
  };

  const completePronunciationPractice = (xpAwarded = 20) => {
    const newState = {
      ...state,
      pronunciationPractices: state.pronunciationPractices + 1,
      xp: state.xp + xpAwarded,
      coins: state.coins + 5
    };
    saveState(newState);
  };

  const addTranslationToHistory = (sourceText, translatedText) => {
    const newHistory = {
      id: Date.now().toString(),
      sourceText,
      translatedText,
      language: state.learningLanguage
    };
    saveState({
      ...state,
      translationHistory: [newHistory, ...state.translationHistory]
    });
  };

  const toggleDownloadPack = (packId) => {
    const current = state.downloadedPacks || [];
    const exists = current.includes(packId);
    const updated = exists ? current.filter(id => id !== packId) : [...current, packId];
    saveState({
      ...state,
      downloadedPacks: updated
    });
  };

  const recordPracticeResult = async (phraseId, score, targetText = '', accuracyRating = '') => {
    const current = state.practicedPhrases || {};
    const existing = current[phraseId] || { attempts: 0, lastScore: 0 };
    const updated = {
      ...current,
      [phraseId]: {
        attempts: existing.attempts + 1,
        lastScore: score
      }
    };
    saveState({
      ...state,
      practicedPhrases: updated,
      xp: state.xp + 15
    });

    // Live sync to Supabase practice_history table
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        const rating = accuracyRating || (score >= 90 ? 'Excellent' : score >= 75 ? 'Good' : 'Needs Practice');
        await supabase.from('practice_history').insert({
          user_id: session.user.id,
          target_text: targetText || phraseId,
          language:
            state.learningLanguage === 'Japanese'
              ? 'ja'
              : state.learningLanguage === 'Hindi'
              ? 'hi'
              : 'en',
          overall_score: score,
          accuracy_rating: rating
        });
      }
    } catch (e) {
      console.warn('Supabase practice_history notice:', e);
    }
  };

  const getDaysUntilDeparture = () => {
    if (!state.trip?.departureDate) return 0;
    const dep = new Date(state.trip.departureDate).getTime();
    const now = new Date().getTime();
    const diff = Math.ceil((dep - now) / (1000 * 3600 * 24));
    return diff > 0 ? diff : 0;
  };

  const calculateScenarioReadiness = () => {
    const map = state.practicedPhrases || {};
    const count = Object.keys(map).length;
    const downloaded = state.downloadedPacks || [];
    const scores = Object.values(map).map(p => p.lastScore || 0);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    return [
      { key: 'intro', title: 'Greetings & Introduction', icon: '👋', ready: count >= 1, masteredCount: count >= 1 ? 1 : 0, totalCount: 3, accuracy: avgScore || 0, status: count >= 1 ? 'ready' : 'needs_practice', statusText: `${count >= 1 ? 1 : 0}/3 Mastered` },
      { key: 'food', title: 'Food & Drinks', icon: '🍙', ready: count >= 2, masteredCount: count >= 2 ? 1 : 0, totalCount: 4, accuracy: avgScore || 0, status: count >= 2 ? 'ready' : 'needs_practice', statusText: `${count >= 2 ? 1 : 0}/4 Mastered` },
      { key: 'restaurant', title: 'Restaurant & Dining', icon: '🍜', ready: count >= 3, masteredCount: count >= 3 ? 1 : 0, totalCount: 3, accuracy: avgScore || 0, status: count >= 3 ? 'ready' : 'needs_practice', statusText: `${count >= 3 ? 1 : 0}/3 Mastered` },
      { key: 'airport', title: 'Airport & Flight', icon: '✈️', ready: downloaded.includes('pack_airport') || count >= 4, masteredCount: downloaded.includes('pack_airport') ? 2 : 0, totalCount: 4, accuracy: avgScore || 0, status: (downloaded.includes('pack_airport') || count >= 4) ? 'ready' : 'needs_practice', statusText: downloaded.includes('pack_airport') ? 'Offline Pack Cached' : '0/4 Practiced' },
      { key: 'shops', title: 'Shops & Tax-Free Paying', icon: '🛍️', ready: count >= 5, masteredCount: count >= 5 ? 1 : 0, totalCount: 3, accuracy: avgScore || 0, status: count >= 5 ? 'ready' : 'needs_practice', statusText: `${count >= 5 ? 1 : 0}/3 Mastered` },
      { key: 'hotel', title: 'Hotel & Luggage', icon: '🏨', ready: count >= 6, masteredCount: count >= 6 ? 1 : 0, totalCount: 3, accuracy: avgScore || 0, status: count >= 6 ? 'ready' : 'needs_practice', statusText: `${count >= 6 ? 1 : 0}/3 Mastered` },
      { key: 'directions', title: 'Directions & Subway', icon: '🗺️', ready: count >= 7, masteredCount: count >= 7 ? 1 : 0, totalCount: 4, accuracy: avgScore || 0, status: count >= 7 ? 'ready' : 'needs_practice', statusText: `${count >= 7 ? 1 : 0}/4 Mastered` },
      { key: 'emergency', title: 'Emergency & Police Box', icon: '🚨', ready: downloaded.includes('pack_emergency'), masteredCount: downloaded.includes('pack_emergency') ? 2 : 0, totalCount: 4, accuracy: avgScore || 0, status: downloaded.includes('pack_emergency') ? 'ready' : 'needs_practice', statusText: downloaded.includes('pack_emergency') ? 'Offline Audio Cached' : '0/4 Practiced' }
    ];
  };

  const resetProgress = () => {
    saveState(DEFAULT_STATE);
  };

  // Demo pass credentials: demo@gmail.com / 12345678
  const login = async (usrOrEmail, pwd) => {
    const input = (usrOrEmail || '').trim();
    const cleanPwd = (pwd || '').trim();

    if (!input || !cleanPwd) {
      return { success: false, error: 'Please enter both email/username and password.' };
    }

    // STRICT PASSWORD RULE: Must be at least 8 characters
    if (cleanPwd.length < 8) {
      return {
        success: false,
        error: 'Password must be at least 8 characters long.'
      };
    }

    try {
      const email = input.includes('@') ? input : `${input}@travellingua.local`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: cleanPwd
      });

      if (error) {
        return { success: false, error: error.message };
      }

      const userId = data.user?.id;
      let profileUpdates = {};
      let remoteSavedPhrases = [];

      // Fetch live user profile from Supabase profiles table
      if (userId) {
        try {
          const { data: prof } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
          if (prof) {
            profileUpdates = {
              username: prof.username || state.username,
              name: prof.full_name || state.name,
              learningLanguage:
                prof.target_language === 'ja'
                  ? 'Japanese'
                  : prof.target_language === 'hi'
                  ? 'Hindi'
                  : 'English'
            };
          }
        } catch (_pe) {}

        // Fetch live saved phrases from Supabase saved_phrases table
        try {
          const { data: phrases } = await supabase
            .from('saved_phrases')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
          if (phrases && phrases.length > 0) {
            remoteSavedPhrases = phrases.map(p => ({
              id: p.id,
              phrase: p.custom_original_text || 'Saved Phrase',
              translation: p.custom_translated_text || '',
              pronunciation: p.custom_romanized || '',
              notes: p.notes || ''
            }));
          }
        } catch (_se) {}
      }

      saveState({
        ...state,
        ...profileUpdates,
        savedPhrases: remoteSavedPhrases.length > 0 ? remoteSavedPhrases : state.savedPhrases,
        email: data.user?.email || state.email,
        isLoggedIn: true
      });
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message || 'Login failed' };
    }
  };

  // Real Supabase Signup with strict 8+ character password rule
  const signup = async (signupData, tripData = {}) => {
    try {
      const finalEmail = signupData.email 
        ? signupData.email.trim() 
        : `${signupData.username.trim().toLowerCase()}@travellingua.local`;
      const finalPassword = (signupData.password || '').trim();

      // STRICT PASSWORD RULE: Minimum 8 characters
      if (finalPassword.length < 8) {
        return {
          success: false,
          error: 'Password must be at least 8 characters long.'
        };
      }

      // 1. Sign up directly in Supabase auth.users
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: finalEmail,
        password: finalPassword,
        options: {
          data: {
            username: signupData.username.trim(),
            full_name: signupData.name.trim(),
          }
        }
      });

      if (authError) {
        return { success: false, error: authError.message };
      }

      const userId = authData.user?.id;

      // 2. Update public.profiles row
      if (userId) {
        try {
          await supabase
            .from('profiles')
            .update({
              username: signupData.username.trim(),
              full_name: signupData.name.trim(),
              native_language: 'en',
              target_language:
                signupData.learningLanguage === 'Japanese'
                  ? 'ja'
                  : signupData.learningLanguage === 'Hindi'
                  ? 'hi'
                  : 'en'
            })
            .eq('id', userId);
        } catch (profileError) {
          console.warn('Profile write warning:', profileError?.message);
        }
      }

      // 3. Sync with FastAPI Backend DB Gateway
      try {
        await fetch(`${getApiBaseUrl()}/api/v1/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: finalEmail,
            username: signupData.username.trim(),
            name: signupData.name.trim(),
            password: finalPassword,
            destination: tripData.destination || 'Tokyo, Japan',
            learning_language: signupData.learningLanguage || 'Japanese',
          })
        });
      } catch (_backendErr) {
        // Non-blocking sync fallback
      }

      // 4. Persist local state for UI responsiveness (with 0 dummy clutter)
      saveState({
        ...state,
        phoneNumber: signupData.phoneNumber || '',
        username: signupData.username || 'traveler',
        name: signupData.name || 'Traveler',
        email: finalEmail,
        password: finalPassword,
        learningLanguage: signupData.learningLanguage || 'Japanese',
        trip: {
          destination: tripData.destination || 'Tokyo, Japan',
          departureDate: tripData.departureDate || '2026-08-25',
          duration: tripData.duration || '14 days',
          purpose: tripData.purpose || 'Backpacking',
          tripType: 'backpacking',
          isCompleted: false
        },
        savedPhrases: [],
        translationHistory: [],
        recentActivity: [],
        notifications: [],
        xp: 0,
        streak: 0,
        isLoggedIn: true
      });

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'Failed to complete registration' };
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signout notice:', e);
    }
    saveState({
      ...state,
      isLoggedIn: false
    });
  };

  return (
    <ProfileContext.Provider
      value={{
        ...state,
        username: state.username,
        profile: {
          username: state.username,
          name: state.name,
          password: state.password,
          learningLanguage: state.learningLanguage
        },
        loading,
        updateProfile,
        addSavedPhrase,
        deleteSavedPhrase,
        updateTrip,
        completeLesson,
        completeSimulation,
        completePronunciationPractice,
        addTranslationToHistory,
        toggleDownloadPack,
        recordPracticeResult,
        getDaysUntilDeparture,
        calculateScenarioReadiness,
        resetProgress,
        login,
        signup,
        logout
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};