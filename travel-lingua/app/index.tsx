import React, { useContext } from 'react';
import { Redirect } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { ProfileContext } from '../context/ProfileContext';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

export default function Index() {
  const { isLoggedIn, loading } = useContext(ProfileContext);

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={T.violet} />
      </View>
    );
  }

  if (isLoggedIn) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/login" />;
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: T.cream,
  },
});
