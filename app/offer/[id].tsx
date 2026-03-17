import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../constants/theme';
import { useOffer } from '../../hooks/useOffer';
import { IOffer, trackOfferClick } from '../../services/api';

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

function formatPrice(value: number | string): string {
  return Number(value).toFixed(2).replace('.', ',');
}

function OfferDetailSkeleton() {
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  return (
    <Animated.View style={{ opacity: pulse }}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonBadgesRow}>
          <View style={styles.skeletonBadge} />
          <View style={styles.skeletonBadge} />
        </View>
        <View style={styles.skeletonTitleLine} />
        <View style={styles.skeletonTitleLineShort} />
        <View style={styles.skeletonPriceSm} />
        <View style={styles.skeletonPriceLg} />
        <View style={styles.skeletonButton} />
      </View>
    </Animated.View>
  );
}

export default function OfferDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: offer, isLoading, isError, refetch } = useOffer(id);

  const original = offer ? Number(offer.originalPrice) : 0;
  const discounted = offer ? Number(offer.discountedPrice) : 0;
  const discount = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;

  const handleViewOffer = async () => {
    if (!offer?.link) return;
    try {
      await trackOfferClick(offer.id);
    } finally {
      await Linking.openURL(offer.link);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.surface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {offer?.title ?? 'Detalhes da oferta'}
        </Text>
      </View>

      {isLoading && <OfferDetailSkeleton />}

      {isError && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Não foi possível carregar a oferta.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      )}

      {offer && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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
          </View>

          <View style={styles.bodyContainer}>
            <View style={styles.badgesRow}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>
                  {CATEGORY_LABEL[offer.category]}
                </Text>
              </View>
              {STORE_LABEL[offer.store] !== '' && (
                <View style={styles.storeBadge}>
                  <Text style={styles.storeBadgeText}>
                    {STORE_LABEL[offer.store]}
                  </Text>
                </View>
              )}
              {discount > 0 && (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountBadgeText}>-{discount}%</Text>
                </View>
              )}
            </View>

            <Text style={styles.title}>{offer.title}</Text>

            <View style={styles.priceContainer}>
              {original > 0 && (
                <Text style={styles.originalPrice}>
                  De R$ {formatPrice(original)}
                </Text>
              )}
              <Text style={styles.discountedPrice}>
                R$ {formatPrice(discounted)}
              </Text>
            </View>

            {!!offer.description && (
              <Text style={styles.description}>{offer.description}</Text>
            )}

            {!!offer.link && (
              <TouchableOpacity
                style={styles.ctaButton}
                onPress={handleViewOffer}
                activeOpacity={0.85}
              >
                <Text style={styles.ctaButtonText}>Ver oferta</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: theme.spacing.md,
  },
  headerTitle: {
    color: theme.colors.surface,
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  imageContainer: {
    backgroundColor: theme.colors.surface,
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: '#F9FAFB',
  },
  imagePlaceholder: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  placeholderEmoji: {
    fontSize: 64,
  },
  bodyContainer: {
    padding: theme.spacing.md,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  categoryBadge: {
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
  storeBadge: {
    backgroundColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  storeBadgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '500',
  },
  discountBadge: {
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
  title: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    marginBottom: theme.spacing.md,
  },
  priceContainer: {
    marginBottom: theme.spacing.md,
  },
  originalPrice: {
    color: theme.colors.textMuted,
    fontSize: 14,
    textDecorationLine: 'line-through',
    marginBottom: theme.spacing.xs,
  },
  discountedPrice: {
    color: theme.colors.success,
    fontSize: 28,
    fontWeight: 'bold',
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  ctaButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  ctaButtonText: {
    color: theme.colors.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  errorText: {
    color: theme.colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },
  retryButtonText: {
    color: theme.colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  // Skeleton
  skeletonImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#E2E8F0',
  },
  skeletonContent: {
    padding: theme.spacing.md,
  },
  skeletonBadgesRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  skeletonBadge: {
    width: 64,
    height: 24,
    borderRadius: theme.borderRadius.full,
    backgroundColor: '#E2E8F0',
  },
  skeletonTitleLine: {
    height: 18,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: '#E2E8F0',
    marginBottom: theme.spacing.sm,
  },
  skeletonTitleLineShort: {
    height: 18,
    width: '60%',
    borderRadius: theme.borderRadius.sm,
    backgroundColor: '#E2E8F0',
    marginBottom: theme.spacing.md,
  },
  skeletonPriceSm: {
    height: 14,
    width: 100,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: '#E2E8F0',
    marginBottom: theme.spacing.sm,
  },
  skeletonPriceLg: {
    height: 32,
    width: 160,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: '#E2E8F0',
    marginBottom: theme.spacing.lg,
  },
  skeletonButton: {
    height: 48,
    borderRadius: theme.borderRadius.md,
    backgroundColor: '#E2E8F0',
    marginTop: theme.spacing.sm,
  },
});
