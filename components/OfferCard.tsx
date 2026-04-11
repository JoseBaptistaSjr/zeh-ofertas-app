import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useWishlist } from '../contexts/WishlistContext';
import { theme } from '../constants/theme';
import { IOffer } from '../services/api';

const STORE_LABEL: Record<IOffer['store'], string> = {
  AMAZON: 'Amazon',
  SHOPEE: 'Shopee',
  MERCADO_LIVRE: 'Mercado Livre',
  MAGALU: 'Magazine Luiza',
  OTHER: '',
};

const CATEGORY_LABEL: Record<IOffer['category'], string> = {
  TECH: 'Tech',
  HOME: 'Casa',
  SMARTPHONES: 'Celulares',
  AUDIO: 'Áudio',
  BEAUTY: 'Beleza',
  OTHER: 'Outros',
};

interface IOfferCardProps {
  offer: IOffer;
}

function formatPrice(value: number | string): string {
  return Number(value).toFixed(2).replace('.', ',');
}

export function OfferCard({ offer }: IOfferCardProps) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useWishlist();
  const original = Number(offer.originalPrice);
  const discounted = Number(offer.discountedPrice);
  const discount = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;
  const favorited = isFavorite(offer.id);

  const handlePress = () => {
    if (!offer.id) return;
    router.push(`/offer/${offer.id}`);
  };

  const handleFavorite = () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login');
      return;
    }
    toggleFavorite(offer.id);
  };

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        {offer.imageUrl ? (
          <Image
            source={{ uri: offer.imageUrl }}
            style={styles.image}
            contentFit="contain"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderEmoji}>🛍️</Text>
          </View>
        )}

        <View style={[styles.categoryBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.categoryBadgeText, { color: colors.surface }]}>
            {CATEGORY_LABEL[offer.category]}
          </Text>
        </View>

        {discount > 0 && (
          <View style={[styles.discountBadge, { backgroundColor: colors.accent }]}>
            <Text style={styles.discountBadgeText}>-{discount}%</Text>
          </View>
        )}

        <Pressable
          style={styles.heartButton}
          onPress={handleFavorite}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons
            name={favorited ? 'heart' : 'heart-outline'}
            size={22}
            color={favorited ? '#E53E3E' : '#FFFFFF'}
            style={styles.heartIcon}
          />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {offer.title}
        </Text>

        <View style={styles.priceContainer}>
          <Text style={[styles.originalPrice, { color: colors.textMuted }]}>R$ {formatPrice(original)}</Text>
          <Text style={[styles.discountedPrice, { color: colors.success }]}>R$ {formatPrice(discounted)}</Text>
        </View>

        {!!offer.couponCode && (
          <View style={[styles.couponBadge, { borderColor: colors.accent }]}>
            <Ionicons name="ticket-outline" size={11} color="#92400E" />
            <Text style={styles.couponText} numberOfLines={1}>
              {offer.couponCode}
            </Text>
          </View>
        )}

        {STORE_LABEL[offer.store] !== '' && (
          <Text style={[styles.store, { color: colors.textMuted }]}>{STORE_LABEL[offer.store]}</Text>
        )}
      </View>
    </TouchableOpacity>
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
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 180,
    backgroundColor: '#F9FAFB',
  },
  imagePlaceholder: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  placeholderEmoji: {
    fontSize: 48,
  },
  categoryBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  discountBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    left: theme.spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  discountBadgeText: {
    color: '#111827',
    fontSize: 12,
    fontWeight: 'bold',
  },
  content: {
    padding: theme.spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  priceContainer: {
    marginTop: theme.spacing.sm,
  },
  originalPrice: {
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  discountedPrice: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  store: {
    fontSize: 13,
    marginTop: theme.spacing.xs,
  },
  couponBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    marginTop: theme.spacing.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    backgroundColor: '#FEFCE8',
  },
  couponText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
  },
  heartButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    zIndex: 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 9999,
    padding: 6,
  },
  heartIcon: {
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
