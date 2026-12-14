import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { TravelTheme } from '../constants/TravelTheme';

const T = TravelTheme.colors;

interface BoardingPassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accentColor?: string;
  hasNotch?: boolean;
  notchPosition?: 'left' | 'right' | 'both';
  cutoutColor?: string;
  hasPerforation?: boolean;
}

export function BoardingPassCard({
  children,
  style,
  accentColor = T.violet,
  hasPerforation = false,
}: BoardingPassCardProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={[styles.topAccentStrip, { backgroundColor: accentColor }]} />
      {hasPerforation && <View style={styles.perforationLine} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: T.white,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: T.slate,
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
    ...TravelTheme.shadows.popMd,
  },
  topAccentStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: T.slate,
  },
  perforationLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 80,
    width: 2,
    borderWidth: 1.5,
    borderColor: T.slate,
    borderStyle: 'dashed',
    zIndex: 5,
  },
});
