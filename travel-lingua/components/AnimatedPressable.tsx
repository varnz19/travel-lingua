import React, { useRef } from 'react';
import { Animated, TouchableWithoutFeedback, ViewStyle, StyleProp } from 'react-native';
import { HapticsManager } from '../utils/HapticsManager';

interface AnimatedPressableProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  enableHaptic?: boolean;
  activeOpacity?: number;
  disabled?: boolean;
}

/**
 * Tactile Playful Geometric pressable: physically snaps into its hard-offset pop shadow
 * (2px X/Y translation) and springs back with crisp bounce.
 */
export const AnimatedPressable: React.FC<AnimatedPressableProps> = ({
  children,
  onPress,
  style,
  scaleTo = 0.985,
  enableHaptic = true,
  disabled = false,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const offsetAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (disabled) return;
    if (enableHaptic) HapticsManager.light();
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: scaleTo,
        useNativeDriver: true,
        speed: 55,
        bounciness: 4,
      }),
      Animated.spring(offsetAnim, {
        toValue: 2,
        useNativeDriver: true,
        speed: 60,
        bounciness: 2,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 32,
        bounciness: 10,
      }),
      Animated.spring(offsetAnim, {
        toValue: 0,
        useNativeDriver: true,
        speed: 32,
        bounciness: 10,
      }),
    ]).start();
  };

  return (
    <TouchableWithoutFeedback
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled}
    >
      <Animated.View
        style={[
          style,
          {
            transform: [
              { translateX: offsetAnim },
              { translateY: offsetAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};
