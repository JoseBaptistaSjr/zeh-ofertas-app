import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Alert,
  Animated,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/EmptyState';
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

function getExpiryLabel(expiresAt: string): string | null {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return null;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return 'Expira em menos de 1h';
  if (hours < 24) return `Expira em ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Expira em ${days} dia${days > 1 ? 's' : ''}`;
}

function OfferDetailSkeleton() {
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 800, useNativeDriver: true }),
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

  const expiryLabel = offer?.expires_at ? getExpiryLabel(offer.expires_at) : null;
  const isUrgent = expiryLabel !== null &&
    (new Date(offer!.expires_at!).getTime() - Date.now()) < 24 * 60 * 60 * 1000;
  const isExpired = offer?.expires_at
    ? new Date(offer.expires_at).getTime() < Date.now()
    : false;

  const handleViewOffer = async () => {
    if (!offer?.link) return;
    try {
      await trackOfferClick(offer.id);
    } catch (err) {
      console.error('[tracking] falha silenciosa:', err);
    } finally {
      try {
        await Linking.openURL(offer.link);
      } catch (linkErr) {
        console.error('[linking] falha ao abrir URL:', linkErr);
        Alert.alert('Erro', 'Não foi possível abrir o link desta oferta no momento.');
      }
    }
  };

  const handleCouponAndGo = async () => {
    if (isExpired) return;
    if (!offer?.coupon_code || !offer?.link) return;
    await Clipboard.setStringAsync(offer.coupon_code);
    Alert.alert('Cupom copiado!', `"${offer.coupon_code}" copiado para a área de transferência.`, [
      { text: 'OK', onPress: handleViewOffer },
    ]);
  };

  const handleShare = async () => {
    if (!offer) return;
    const couponLine = offer.coupon_code ? `🎟️ Cupom: ${offer.coupon_code}\n` : '';
    const storeLine = STORE_LABEL[offer.store] ? `🏪 ${STORE_LABEL[offer.store]}\n` : '';
    const message =
      `🔥 ${offer.title}\n` +
      `💰 De R$ ${formatPrice(original)} por R$ ${formatPrice(discounted)}\n` +
      storeLine +
      couponLine +
      `🔗 ${offer.link}\n\n` +
      `Encontrei no app Ofertas do Zeh!`;
    await Share.share({ message });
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
        {offer && !isExpired && (
          <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
            <Ionicons name="share-social-outline" size={24} color={theme.colors.surface} />
          </TouchableOpacity>
        )}
      </View>

      {isLoading && <OfferDetailSkeleton />}

      {isError && (
        <EmptyState
          icon="cloud-offline-outline"
          title="Erro ao carregar"
          message="Verifique sua conexão e tente novamente"
          buttonLabel="Tentar novamente"
          onButtonPress={refetch}
        />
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
              {isExpired ? (
                <View style={[styles.expiryBadge, styles.expiryBadgeUrgent]}>
                  <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.expiryBadgeText}>Expirada</Text>
                </View>
              ) : expiryLabel ? (
                <View style={[styles.expiryBadge, isUrgent && styles.expiryBadgeUrgent]}>
                  <Ionicons
                    name="time-outline"
                    size={11}
                    color={isUrgent ? '#FFFFFF' : theme.colors.surface}
                  />
                  <Text style={styles.expiryBadgeText}>{expiryLabel}</Text>
                </View>
              ) : null}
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
              isExpired ? (
                <>
                  {!!offer.coupon_code && (
                    <TouchableOpacity
                      style={[styles.couponButton, styles.couponButtonDisabled]}
                      disabled
                      activeOpacity={1}
                    >
                      <Ionicons name="pricetag-outline" size={18} color="#111827" />
                      <Text style={styles.couponButtonText}>
                        Copiar cupom e ir para a loja
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.ctaButton, styles.ctaButtonDisabled]}
                    disabled
                    activeOpacity={1}
                  >
                    <Text style={[styles.ctaButtonText, styles.ctaButtonDisabledText]}>
                      Oferta Expirada
                    </Text>
                  </TouchableOpacity>
                </>
              ) : offer.coupon_code ? (
                <TouchableOpacity
                  style={styles.couponButton}
                  onPress={handleCouponAndGo}
                  activeOpacity={0.85}
                >
                  <Ionicons name="pricetag-outline" size={18} color="#111827" />
                  <Text style={styles.couponButtonText}>
                    Copiar cupom e ir para a loja
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.ctaButton}
                  onPress={handleViewOffer}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ctaButtonText}>Ver oferta</Text>
                </TouchableOpacity>
              )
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
  shareButton: {
    marginLeft: theme.spacing.md,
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
  expiryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  expiryBadgeUrgent: {
    backgroundColor: '#DC2626',
  },
  expiryBadgeText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontWeight: '500',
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
  couponButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.accent,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.sm,
  },
  couponButtonDisabled: {
    opacity: 0.5,
  },
  couponButtonText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: 'bold',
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
  ctaButtonDisabled: {
    backgroundColor: theme.colors.border,
    opacity: 0.5,
  },
  ctaButtonDisabledText: {
    color: theme.colors.textMuted,
  },
});
