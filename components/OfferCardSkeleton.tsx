import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { theme } from '../constants/theme';

function SkeletonBox({ style }: { style: object }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const { colors } = useAppTheme();

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return <Animated.View style={[styles.bone, { backgroundColor: colors.border }, style, { opacity }]} />;
}

export function OfferCardSkeleton() {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <SkeletonBox style={styles.image} />
      <View style={styles.content}>
        <SkeletonBox style={styles.titleLine1} />
        <SkeletonBox style={styles.titleLine2} />
        <SkeletonBox style={styles.priceLine} />
        <View style={styles.footer}>
          <SkeletonBox style={styles.storeLine} />
          <SkeletonBox style={styles.buttonLine} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    margin: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  bone: {
    borderRadius: theme.borderRadius.sm,
  },
  image: {
    width: '100%',
    height: 180,
    borderRadius: 0,
  },
  content: {
    padding: theme.spacing.sm,
  },
  titleLine1: {
    height: 13,
    width: '90%',
    marginBottom: 6,
  },
  titleLine2: {
    height: 13,
    width: '65%',
    marginBottom: theme.spacing.sm,
  },
  priceLine: {
    height: 17,
    width: '55%',
    marginBottom: theme.spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  storeLine: {
    height: 12,
    width: '40%',
  },
  buttonLine: {
    height: 26,
    width: '38%',
    borderRadius: theme.borderRadius.sm,
  },
});
