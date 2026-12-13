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
}: BoardingPassCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: T.white,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: T.slate,
    padding: 16,
    ...TravelTheme.shadows.popMd,
  },
});
