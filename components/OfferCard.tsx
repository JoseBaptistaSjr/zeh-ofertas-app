import { Image } from 'expo-image';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { IOffer } from '../services/api';
import { theme } from '../constants/theme';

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
  onPress: () => void;
}

function formatPrice(value: number | string): string {
  return Number(value).toFixed(2).replace('.', ',');
}

export function OfferCard({ offer, onPress }: IOfferCardProps) {
  const original = Number(offer.originalPrice);
  const discounted = Number(offer.discountedPrice);
  const discount = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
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

        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {CATEGORY_LABEL[offer.category]}
          </Text>
        </View>

        {discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>-{discount}%</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {offer.title}
        </Text>

        <View style={styles.priceContainer}>
          <Text style={styles.originalPrice}>R$ {formatPrice(original)}</Text>
          <Text style={styles.discountedPrice}>R$ {formatPrice(discounted)}</Text>
        </View>

        <View style={styles.footer}>
          {STORE_LABEL[offer.store] !== '' && (
            <Text style={styles.store}>{STORE_LABEL[offer.store]}</Text>
          )}
          {!!offer.link && (
            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => Linking.openURL(offer.link)}
              activeOpacity={0.75}
            >
              <Text style={styles.linkButtonText}>Ver oferta</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    margin: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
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
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  categoryBadgeText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontWeight: '500',
  },
  discountBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    left: theme.spacing.sm,
    backgroundColor: theme.colors.accent,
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
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  priceContainer: {
    marginTop: theme.spacing.sm,
  },
  originalPrice: {
    color: theme.colors.textMuted,
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  discountedPrice: {
    color: theme.colors.success,
    fontSize: 17,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
  store: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  linkButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.sm,
  },
  linkButtonText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontWeight: '600',
  },
});
