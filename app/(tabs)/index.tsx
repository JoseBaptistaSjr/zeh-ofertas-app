import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { useNetInfo } from '@react-native-community/netinfo';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryChip } from '../../components/CategoryChip';
import { EmptyState } from '../../components/EmptyState';
import { FeaturedBanner } from '../../components/FeaturedBanner';
import { OfferCard } from '../../components/OfferCard';
import { OfferCardSkeleton } from '../../components/OfferCardSkeleton';
import { SearchBar } from '../../components/SearchBar';
import { useAppTheme } from '../../contexts/ThemeContext';
import { theme } from '../../constants/theme';
import { useFeaturedOffers } from '../../hooks/useFeaturedOffers';
import { useOffers } from '../../hooks/useOffers';
import { useSearchHistory } from '../../hooks/useSearchHistory';
import { IOffer } from '../../services/api';

const CATEGORY_FILTERS = [
  { label: '🔥 Todas', value: '' },
  { label: '💻 Tech', value: 'TECH' },
  { label: '📱 Celulares', value: 'SMARTPHONES' },
  { label: '🎧 Áudio', value: 'AUDIO' },
  { label: '🏠 Casa', value: 'HOME' },
  { label: '💄 Beleza', value: 'BEAUTY' },
  { label: '📦 Outros', value: 'OTHER' },
] as const;

type CategoryValue = (typeof CATEGORY_FILTERS)[number]['value'];

function formatLastUpdated(date: Date): string {
  const diffMin = Math.floor((new Date().getTime() - date.getTime()) / 60000);
  if (diffMin < 1) return 'Atualizado agora';
  if (diffMin === 1) return 'Atualizado há 1 min';
  if (diffMin < 60) return `Atualizado há ${diffMin} min`;
  return `Atualizado às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export default function HomeScreen() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryValue>('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const { history, addSearchTerm, removeSearchTerm, clearHistory } = useSearchHistory();
  const netInfo = useNetInfo();
  const isOffline = netInfo.isConnected === false;
  const { colors } = useAppTheme();
  const { data: featuredOffers } = useFeaturedOffers();

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    isError,
  } = useOffers({
    search: search.length >= 3 ? search : undefined,
    category: activeCategory || undefined,
  });

  const offers = data?.pages.flatMap((page) => page.data) ?? [];

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleCategoryChange = useCallback((value: CategoryValue) => {
    setActiveCategory(value);
  }, []);

  const handleSearchFocus = useCallback(() => {
    setIsSearchFocused(true);
  }, []);

  const handleSearchBlur = useCallback(() => {
    setTimeout(() => setIsSearchFocused(false), 200);
  }, []);

  const handleSearchSubmit = useCallback((term: string) => {
    if (term.trim().length >= 3) {
      addSearchTerm(term.trim());
    }
    Keyboard.dismiss();
    setIsSearchFocused(false);
  }, [addSearchTerm]);

  const handleHistoryItemPress = useCallback((term: string) => {
    setSearch(term);
    addSearchTerm(term);
    Keyboard.dismiss();
    setIsSearchFocused(false);
  }, [addSearchTerm]);

  const handleRefresh = useCallback(async () => {
    if (isOffline) return;
    await refetch();
    setLastUpdated(new Date());
  }, [isOffline, refetch]);

  const renderItem = useCallback(
    ({ item }: { item: IOffer }) => <OfferCard offer={item} />,
    [],
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.searchWrapper, { backgroundColor: colors.primary }]}>
        <View style={styles.headerBranding}>
          <Ionicons name="pricetag" size={22} color={colors.accent} />
          <Text style={[styles.headerTitle, { color: colors.surface }]}>Ofertas do Zeh</Text>
        </View>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
          onSubmit={handleSearchSubmit}
        />
      </View>

      {isOffline && offers.length > 0 && (
        <View style={[styles.offlineBanner, { backgroundColor: colors.accent }]}>
          <Text style={styles.offlineBannerText}>
            Você está navegando offline. As ofertas podem estar desatualizadas.
          </Text>
        </View>
      )}

      {isSearchFocused && history.length > 0 ? (
        <View style={[styles.historyContainer, { backgroundColor: colors.background }]}>
          <View style={styles.historyHeader}>
            <Text style={[styles.historyTitle, { color: colors.textMuted }]}>Pesquisas recentes</Text>
            <Pressable onPress={clearHistory} hitSlop={8}>
              <Text style={[styles.historyClear, { color: colors.primary }]}>Limpar</Text>
            </Pressable>
          </View>

          {history.map((term, index) => (
            <Pressable
              key={`${term}-${index}`}
              style={[styles.historyItem, { borderBottomColor: colors.border }]}
              onPress={() => handleHistoryItemPress(term)}
            >
              <Ionicons name="time-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.historyItemText, { color: colors.text }]} numberOfLines={1}>
                {term}
              </Text>
              <Pressable
                onPress={() => removeSearchTerm(term)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </Pressable>
          ))}
        </View>
      ) : isOffline && offers.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Sem conexão"
          message="Verifique sua internet e tente novamente."
          buttonLabel="Recarregar"
          onButtonPress={refetch}
        />
      ) : isLoading ? (
        <View style={styles.skeletonGrid}>
          {[0, 1, 2, 3].map((i) => (
            <OfferCardSkeleton key={i} />
          ))}
        </View>
      ) : isError ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Erro ao carregar"
          message="Verifique sua conexão e tente novamente"
          buttonLabel="Tentar novamente"
          onButtonPress={refetch}
        />
      ) : (
        <FlatList
          data={offers}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {featuredOffers && featuredOffers.length > 0 && (
                <FeaturedBanner offers={featuredOffers} />
              )}
              <Text style={[styles.lastUpdated, { color: colors.textMuted }]}>
                {formatLastUpdated(lastUpdated)}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsContainer}
                style={styles.chipsScroll}
              >
                {CATEGORY_FILTERS.map(filter => (
                  <CategoryChip
                    key={filter.value}
                    label={filter.label}
                    isActive={activeCategory === filter.value}
                    onPress={() => handleCategoryChange(filter.value)}
                  />
                ))}
              </ScrollView>
            </>
          }
          refreshing={isRefetching && !isFetchingNextPage}
          onRefresh={handleRefresh}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            !isLoading ? (
              <EmptyState
                icon="search-outline"
                title="Nenhuma oferta encontrada"
                message="Tente buscar por outro termo"
                buttonLabel="Limpar busca"
                onButtonPress={() => setSearch('')}
              />
            ) : null
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footer}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrapper: {
    paddingTop: theme.spacing.sm,
  },
  headerBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: theme.spacing.xs,
  },
  listContent: {
    padding: theme.spacing.xs,
  },
  footer: {
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  offlineBanner: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  offlineBannerText: {
    color: '#111827',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
  lastUpdated: {
    fontSize: 12,
    textAlign: 'right',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chipsContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  historyContainer: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  historyClear: {
    fontSize: 13,
    fontWeight: '600',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyItemText: {
    flex: 1,
    fontSize: 15,
  },
});
