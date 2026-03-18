import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/EmptyState';
import { OfferCard } from '../../components/OfferCard';
import { OfferCardSkeleton } from '../../components/OfferCardSkeleton';
import { SearchBar } from '../../components/SearchBar';
import { theme } from '../../constants/theme';
import { useOffers } from '../../hooks/useOffers';
import { IOffer } from '../../services/api';

export default function HomeScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    isError,
  } = useOffers({ search: search.length >= 3 ? search : undefined });

  const offers = data?.pages.flatMap((page) => page.data) ?? [];

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: IOffer }) => (
      <OfferCard offer={item} onPress={() => router.push(`/offer/${item.id}`)} />
    ),
    [router],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.searchWrapper}>
        <View style={styles.headerBranding}>
          <Ionicons name="pricetag" size={22} color={theme.colors.accent} />
          <Text style={styles.headerTitle}>Ofertas do Zeh</Text>
        </View>
        <SearchBar value={search} onChangeText={setSearch} />
      </View>

      {isLoading ? (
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
          refreshing={isRefetching && !isFetchingNextPage}
          onRefresh={refetch}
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
                <ActivityIndicator size="small" color={theme.colors.primary} />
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
    backgroundColor: theme.colors.background,
  },
  searchWrapper: {
    backgroundColor: theme.colors.primary,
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
    color: theme.colors.surface,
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
});
