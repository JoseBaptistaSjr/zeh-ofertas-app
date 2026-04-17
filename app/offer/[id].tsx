import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/EmptyState';
import { useAppTheme } from '../../contexts/ThemeContext';
import { theme } from '../../constants/theme';
import { useOffer } from '../../hooks/useOffer';
import { usePostHog } from 'posthog-react-native';
import { IOffer, reportOffer, trackOfferClick } from '../../services/api';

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
  const { colors } = useAppTheme();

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
      <View style={[styles.skeletonImage, { backgroundColor: colors.border }]} />
      <View style={styles.skeletonContent}>
        <View style={styles.skeletonBadgesRow}>
          <View style={[styles.skeletonBadge, { backgroundColor: colors.border }]} />
          <View style={[styles.skeletonBadge, { backgroundColor: colors.border }]} />
        </View>
        <View style={[styles.skeletonTitleLine, { backgroundColor: colors.border }]} />
        <View style={[styles.skeletonTitleLineShort, { backgroundColor: colors.border }]} />
        <View style={[styles.skeletonPriceSm, { backgroundColor: colors.border }]} />
        <View style={[styles.skeletonPriceLg, { backgroundColor: colors.border }]} />
        <View style={[styles.skeletonButton, { backgroundColor: colors.border }]} />
      </View>
    </Animated.View>
  );
}

export default function OfferDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: offer, isLoading, isError, refetch } = useOffer(id);
  const { colors } = useAppTheme();
  const posthog = usePostHog();
  const [hasReported, setHasReported] = useState(false);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (!id) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <EmptyState
          icon="alert-circle-outline"
          title="Oferta não encontrada"
          message="O link pode estar incorreto ou expirado"
          buttonLabel="Ir para Home"
          onButtonPress={() => router.replace('/')}
        />
      </SafeAreaView>
    );
  }

  const original = offer ? Number(offer.originalPrice) : 0;
  const discounted = offer ? Number(offer.discountedPrice) : 0;
  const discount = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;

  const expiryLabel = offer?.expiresAt ? getExpiryLabel(offer.expiresAt) : null;
  const isUrgent = expiryLabel !== null &&
    (new Date(offer!.expiresAt!).getTime() - Date.now()) < 24 * 60 * 60 * 1000;
  const isExpired = offer?.expiresAt
    ? new Date(offer.expiresAt).getTime() < Date.now()
    : false;

  const handleViewOffer = async () => {
    if (!offer?.link) return;
    posthog?.capture('offer_clicked', {
      offer_id: id,
      store: offer.store,
      original_price: offer.originalPrice,
      discounted_price: offer.discountedPrice,
      category: offer.category,
    });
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
    if (!offer?.couponCode || !offer?.link) return;
    await Clipboard.setStringAsync(offer.couponCode);
    Alert.alert('Cupom copiado!', `"${offer.couponCode}" copiado para a área de transferência.`, [
      { text: 'OK', onPress: handleViewOffer },
    ]);
  };

  const handleReport = async () => {
    if (hasReported) return;
    try {
      await reportOffer(id);
      setHasReported(true);
      posthog?.capture('offer_reported', { offer_id: id });
      Alert.alert('Obrigado!', 'Recebemos o seu aviso e vamos analisar a oferta.');
    } catch {
      Alert.alert('Erro', 'Não foi possível enviar o aviso agora. Tente novamente.');
    }
  };

  const handleShare = async () => {
    if (!offer) return;
    const couponLine = offer.couponCode ? `🎟️ Cupom: ${offer.couponCode}\n` : '';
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.surface} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.surface }]} numberOfLines={1}>
          {offer?.title ?? 'Detalhes da oferta'}
        </Text>
        {offer && !isExpired && (
          <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
            <Ionicons name="share-social-outline" size={24} color={colors.surface} />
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
          <View style={[styles.imageContainer, { backgroundColor: colors.surface }]}>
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
              <View style={[styles.categoryBadge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.categoryBadgeText, { color: colors.surface }]}>
                  {CATEGORY_LABEL[offer.category]}
                </Text>
              </View>
              {STORE_LABEL[offer.store] !== '' && (
                <View style={[styles.storeBadge, { backgroundColor: colors.border }]}>
                  <Text style={[styles.storeBadgeText, { color: colors.text }]}>
                    {STORE_LABEL[offer.store]}
                  </Text>
                </View>
              )}
              {discount > 0 && (
                <View style={[styles.discountBadge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.discountBadgeText}>-{discount}%</Text>
                </View>
              )}
              {isExpired ? (
                <View style={[styles.expiryBadge, styles.expiryBadgeUrgent]}>
                  <Ionicons name="time-outline" size={11} color="#FFFFFF" />
                  <Text style={styles.expiryBadgeText}>Expirada</Text>
                </View>
              ) : expiryLabel ? (
                <View style={[styles.expiryBadge, { backgroundColor: colors.primary }, isUrgent && styles.expiryBadgeUrgent]}>
                  <Ionicons
                    name="time-outline"
                    size={11}
                    color={isUrgent ? '#FFFFFF' : colors.surface}
                  />
                  <Text style={styles.expiryBadgeText}>{expiryLabel}</Text>
                </View>
              ) : null}
            </View>

            <Text style={[styles.title, { color: colors.text }]}>{offer.title}</Text>

            <View style={styles.priceContainer}>
              {original > 0 && (
                <Text style={[styles.originalPrice, { color: colors.textMuted }]}>
                  De R$ {formatPrice(original)}
                </Text>
              )}
              <Text style={[styles.discountedPrice, { color: colors.success }]}>
                R$ {formatPrice(discounted)}
              </Text>
            </View>

            {!!offer.description && (
              <Text style={[styles.description, { color: colors.textMuted }]}>{offer.description}</Text>
            )}

            {!!offer.link && (
              isExpired ? (
                <>
                  {!!offer.couponCode && (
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
                    style={[styles.ctaButton, { backgroundColor: colors.border }, styles.ctaButtonDisabled]}
                    disabled
                    activeOpacity={1}
                  >
                    <Text style={[styles.ctaButtonText, { color: colors.textMuted }]}>
                      Oferta Expirada
                    </Text>
                  </TouchableOpacity>
                </>
              ) : offer.couponCode ? (
                <TouchableOpacity
                  style={[styles.couponButton, { backgroundColor: colors.accent }]}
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
                  style={[styles.ctaButton, { backgroundColor: colors.primary }]}
                  onPress={handleViewOffer}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.ctaButtonText, { color: colors.surface }]}>Ver oferta</Text>
                </TouchableOpacity>
              )
            )}
            <Pressable
              style={styles.reportButton}
              onPress={handleReport}
              disabled={hasReported}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={hasReported ? 'checkmark-circle-outline' : 'flag-outline'}
                size={16}
                color={colors.textMuted}
              />
              <Text style={[styles.reportText, { color: colors.textMuted }]}>
                {hasReported ? 'Oferta reportada. Obrigado!' : 'Achou algum problema? Reportar oferta'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: theme.spacing.md,
  },
  headerTitle: {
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
  imageContainer: {},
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  storeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  storeBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  discountBadge: {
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  expiryBadgeUrgent: {
    backgroundColor: '#DC2626',
  },
  expiryBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    marginBottom: theme.spacing.md,
  },
  priceContainer: {
    marginBottom: theme.spacing.md,
  },
  originalPrice: {
    fontSize: 14,
    textDecorationLine: 'line-through',
    marginBottom: theme.spacing.xs,
  },
  discountedPrice: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  ctaButton: {
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  ctaButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  couponButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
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
  },
  skeletonTitleLine: {
    height: 18,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  skeletonTitleLineShort: {
    height: 18,
    width: '60%',
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.md,
  },
  skeletonPriceSm: {
    height: 14,
    width: 100,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  skeletonPriceLg: {
    height: 32,
    width: 160,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.lg,
  },
  skeletonButton: {
    height: 48,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.sm,
  },
  ctaButtonDisabled: {
    opacity: 0.5,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: theme.spacing.md,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  reportText: {
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
