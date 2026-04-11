import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../components/EmptyState';
import { OfferCard } from '../../components/OfferCard';
import { OfferCardSkeleton } from '../../components/OfferCardSkeleton';
import { useAuth } from '../../contexts/AuthContext';
import { useAppTheme } from '../../contexts/ThemeContext';
import { useWishlistOffers } from '../../hooks/useWishlistOffers';
import { theme } from '../../constants/theme';
import { IOffer } from '../../services/api';

export default function WishlistScreen() {
  const { colors } = useAppTheme();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const { data: offers, isLoading, isError, refetch } = useWishlistOffers();

  const renderItem = useCallback(
    ({ item }: { item: IOffer }) => <OfferCard offer={item} />,
    [],
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Favoritos</Text>
      </View>

      {!isAuthenticated ? (
        <EmptyState
          icon="heart-outline"
          title="Faça login para ver seus favoritos"
          message="Salve ofertas e acompanhe os melhores preços"
          buttonLabel="Entrar"
          onButtonPress={() => router.push('/(auth)/login')}
        />
      ) : isLoading ? (
        <View style={styles.skeletonGrid}>
          {[0, 1, 2, 3].map(i => <OfferCardSkeleton key={i} />)}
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
          data={offers || []}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          refreshing={false}
          onRefresh={refetch}
          ListEmptyComponent={
            <EmptyState
              icon="heart-outline"
              title="Nenhum favorito ainda"
              message="Toque no coração nos cards para salvar ofertas aqui"
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    padding: theme.spacing.xs,
  },
  columnWrapper: { justifyContent: 'space-between' },
  listContent: { padding: theme.spacing.xs },
});
