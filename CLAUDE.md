# CLAUDE.md — Ofertas do Zeh (App Mobile)

> Guia de colaboração para desenvolvimento assistido por IA.
> Este arquivo é lido automaticamente pelo Claude Code a cada sessão.

---

## Contexto do Projeto

**Ofertas do Zeh** é um app mobile de vitrine de ofertas/promoções para o consumidor final.
O objetivo é apresentar produtos com desconto de forma visualmente atrativa, permitindo
que o usuário acesse o link de afiliado diretamente no app da loja (Amazon/Shopee).

- **Stack principal:** React Native · Expo SDK 55 · TypeScript · Expo Router · PostHog Analytics
- **Estilização:** StyleSheet.create nativo do React Native + theme.ts
- **Estado/Cache:** TanStack Query (React Query)
- **HTTP:** Axios
- **Plataforma:** Android (foco) + iOS
- **Fase atual:** revisão para portfólio — typecheck, lint, testes e `expo-doctor` no CI; contexts de auth e favoritos cobertos por testes. Pendente: screenshots do README

---

## Identidade Visual

- **Nome:** Ofertas do Zeh
- **Cor primária:** `#6B21A8` (roxo escuro)
- **Cor de destaque:** `#FACC15` (amarelo)
- **Cor de fundo:** `#F5F5F7` (cinza claro)
- **Cor de sucesso/preço:** `#16A34A` (verde)
- **Tipografia:** System font (SF Pro no iOS, Roboto no Android)

---

## API Backend

- **Base URL:** sempre `EXPO_PUBLIC_API_URL` do `.env`, em qualquer build (ver `.env.example`); sem ela, `http://10.0.2.2:3000` (emulador Android). Nunca fixar uma URL de produção no código
- **Autenticação:** Não necessária para rotas públicas do app

### Endpoints públicos utilizados pelo app:

| Endpoint                | Descrição                                             |
| ----------------------- | ----------------------------------------------------- |
| `GET /offers`           | Listagem com paginação, filtros e busca               |
| `GET /offers/:id`       | Detalhe de uma oferta                                 |
| `GET /offers/:id/track` | Registra clique e redireciona para o link de afiliado |

### Parâmetros de filtro disponíveis:

- `page`, `limit` — paginação
- `store` — AMAZON, SHOPEE, MERCADO_LIVRE, MAGALU
- `status` — ACTIVE, INACTIVE, EXPIRED
- `category` — TECH, HOME, SMARTPHONES, AUDIO, BEAUTY, OTHER
- `search` — busca por título (mínimo 3 caracteres)
- `orderByClicks` — asc | desc

---

## Estrutura de Pastas

```
app/
├── (auth)/
│   ├── _layout.tsx        ← Redireciona para tabs se autenticado ✅
│   ├── login.tsx          ← Tela de login ✅
│   └── register.tsx       ← Tela de registro ✅
├── (tabs)/
│   ├── index.tsx          ← Home (listagem de ofertas) ✅
│   ├── categories.tsx     ← Filtro por categorias ✅
│   ├── wishlist.tsx       ← Favoritos (requer auth) ✅
│   ├── settings.tsx       ← Ajustes + perfil de conta ✅
│   └── _layout.tsx        ← Tab navigation ✅
├── offer/
│   └── [id].tsx           ← Detalhe da oferta ✅
├── category/
│   └── [slug].tsx         ← Ofertas por categoria ✅
└── _layout.tsx            ← Root layout (AuthProvider + ThemeProvider) ✅

components/
├── OfferCard.tsx          ← Card de oferta ✅
├── FeaturedBanner.tsx     ← Carrossel horizontal de destaques ✅
├── SearchBar.tsx          ← Barra de busca ✅
├── EmptyState.tsx         ← Estado vazio reutilizável ✅
├── OfferCardSkeleton.tsx  ← Skeleton de loading ✅
└── CategoryChip.tsx       ← Chip de filtro por categoria ✅

hooks/
├── useOffers.ts           ← TanStack Query para listagem ✅
├── useOffer.ts            ← TanStack Query para detalhe ✅
├── useOffersByCategory.ts ← TanStack Query por categoria ✅
├── useFeaturedOffers.ts   ← useQuery para destaques (isFeatured=true, sem paginação) ✅
├── useWishlistOffers.ts   ← useQuery para ofertas favoritadas (enabled se autenticado) ✅
├── useSearchHistory.ts    ← Histórico de buscas com AsyncStorage (max 10 itens) ✅
└── useTheme.ts            ← Lê preferência de tema (AsyncStorage + useColorScheme) ✅

contexts/
├── ThemeContext.tsx        ← ThemeProvider + useAppTheme hook ✅
├── AuthContext.tsx         ← AuthProvider + useAuth hook (SecureStore + Bearer token; só descarta o token salvo em 401/403, não em erro de rede; login que falha ao carregar o usuário não deixa token salvo) ✅
└── WishlistContext.tsx     ← WishlistProvider + useWishlist hook (toggle otimista com rollback; ignora carga que termina após logout) ✅

services/
├── api.ts                 ← Instância do Axios + funções de API ✅
└── pushNotifications.ts   ← Registro de push token + setNotificationHandler ✅

constants/
└── theme.ts               ← Cores light/dark, espaçamentos e tipografia ✅
```

---

## Qualidade de Código

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint (config flat do Expo), --max-warnings 0
npm test            # Jest com preset jest-expo + @testing-library/react-native
```

- O `lint` chama o **ESLint direto**, não `expo lint`: no CI e em terminais sem TTY o `expo lint` saía com código 0 sem analisar nada.
- `react-test-renderer` fica fixado na **mesma versão do `react`** (hoje 19.2.0); versões mais novas exigem um React mais novo e quebram o `npm install`.
- Testes ficam em `__tests__/` ao lado do código testado. Contexts são testados com `renderHook` e as dependências nativas mockadas (SecureStore, PostHog, push).
- Para testar ações que lançam erro, capture o erro **dentro** do `act` (helper `rejectionOf` em `contexts/__tests__/AuthContext.test.tsx`); `await expect(act(...)).rejects` pode concluir antes de o provider terminar o `catch`.
- O CI (`.github/workflows/ci.yml`) roda typecheck, lint, testes e `expo-doctor` (bloqueante, versão fixa). A checagem de versões do SDK roda à parte e só avisa: ela compara com o último patch publicado pela Expo, e um patch novo quebraria o CI sem mudança no repositório.
- Dependências do Expo: atualizar com `npx expo install --fix` (nunca `npm install` direto), conferir com `npx expo-doctor`, e gerar um build de desenvolvimento novo antes do merge — mudanças nativas não aparecem no build antigo.

---

## Convenções de Código

| Categoria              | Convenção                            |
| ---------------------- | ------------------------------------ |
| Arquivos de componente | `PascalCase.tsx`                     |
| Hooks                  | `camelCase.ts` com prefixo `use`     |
| Serviços               | `camelCase.ts`                       |
| Constantes             | `camelCase.ts`                       |
| Estilos                | `StyleSheet.create` com `theme.ts`   |

---

## Padrões de Componentes

- Componentes funcionais com TypeScript sempre
- Props tipadas com `interface` (prefixo `I`)
- Evitar `any` — usar tipos explícitos
- Imagens de produto: usar `expo-image` para cache automático
- Deep links: usar `Linking.openURL()` do React Native para abrir apps nativos

---

## Padrões de Estilo

- **Sempre** usar `StyleSheet.create` — **nunca** usar `className` em componentes React Native
- **Sempre** usar `theme.ts` para cores, espaçamentos e border radius — nunca hardcodar valores visuais
- `StyleSheet.create` deve ser declarado **fora** da função do componente, no final do arquivo
- **Sempre** adicionar `elevation` para sombras no Android + `shadowColor/shadowOpacity/shadowRadius` para iOS
- Exemplo correto:
  ```tsx
  export function MeuComponente() { ... }
  const styles = StyleSheet.create({ ... });
  ```

---

## Deep Linking de Afiliados

Ao clicar em "Ver oferta", o app deve:

1. Chamar `GET /offers/:id/track` para registrar o clique
2. Tentar abrir o app nativo (Amazon/Shopee) via deep link
3. Fallback para o navegador se o app não estiver instalado

Exemplos de deep links:

- Amazon: `intent://www.amazon.com.br/dp/{ASIN}#Intent;scheme=https;package=com.amazon.mShop.android.shopping;end`
- Shopee: `shopee://` + URL

---

## Restrições para o Assistente

- **Nunca** usar `className` em componentes React Native
- **Nunca** usar `StyleSheet.create` dentro de funções de componente
- **Nunca** commitar automaticamente sem instrução explícita
- **Sempre** usar `expo-image` em vez de `Image` do React Native
- **Sempre** tipar props e retornos de funções
- **Sempre** usar `theme.ts` para todos os valores visuais
- **Sempre** que um novo componente ou tela for criado, atualizar este arquivo
- Ao gerar código, seguir **rigorosamente** as convenções definidas aqui

---

_Mantido em sincronia com as decisões de arquitetura do projeto._
