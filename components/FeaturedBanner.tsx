import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { theme } from '../constants/theme';
import { IOffer } from '../services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.85;
const CARD_HEIGHT = CARD_WIDTH * (9 / 16);

interface IFeaturedBannerProps {
  offers: IOffer[];
}

function formatPrice(value: number | string): string {
  return Number(value).toFixed(2).replace('.', ',');
}

export function FeaturedBanner({ offers }: IFeaturedBannerProps) {
  const router = useRouter();
  const { colors } = useAppTheme();

  if (offers.length === 0) return null;

  const renderItem = ({ item }: { item: IOffer }) => {
    const original = Number(item.originalPrice);
    const discounted = Number(item.discountedPrice);
    const discount = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surface }]}
        activeOpacity={0.85}
        onPress={() => router.push(`/offer/${item.id}`)}
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: colors.primary }]}>
            <Text style={styles.placeholderEmoji}>🔥</Text>
          </View>
        )}

        <View style={styles.overlay}>
          <View style={[styles.featuredBadge, { backgroundColor: colors.accent }]}>
            <Text style={styles.featuredBadgeText}>⭐ DESTAQUE</Text>
          </View>

          <View style={styles.overlayContent}>
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            <View style={styles.priceRow}>
              {original > discounted && (
                <Text style={styles.priceOld}>R$ {formatPrice(original)}</Text>
              )}
              <Text style={styles.priceNew}>R$ {formatPrice(discounted)}</Text>
              {discount > 0 && (
                <View style={styles.discountPill}>
                  <Text style={styles.discountText}>-{discount}%</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>⭐ Destaques</Text>
      <FlatList
        data={offers}
        keyExtractor={(item) => `featured-${item.id}`}
        renderItem={renderItem}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + theme.spacing.sm}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  listContent: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 48,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  featuredBadge: {
    alignSelf: 'flex-start',
    margin: theme.spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  featuredBadgeText: {
    color: '#111827',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  overlayContent: {
    padding: theme.spacing.md,
    paddingTop: theme.spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderBottomLeftRadius: theme.borderRadius.lg,
    borderBottomRightRadius: theme.borderRadius.lg,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  priceOld: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  priceNew: {
    color: '#48BB78',
    fontSize: 18,
    fontWeight: '800',
  },
  discountPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
