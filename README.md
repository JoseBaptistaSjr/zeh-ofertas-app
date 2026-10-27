# 📱 Ofertas do Zeh — App Mobile

> Vitrine de ofertas e promoções para consumidores finais, com favoritos na nuvem, Dark Mode, Deep Linking e push notifications.

![CI](https://github.com/JoseBaptistaSjr/zeh-ofertas-app/actions/workflows/ci.yml/badge.svg)
![Expo](https://img.shields.io/badge/Expo-SDK_55-000020?logo=expo)
![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-FF4154?logo=reactquery)

<p align="center">
  <img src="./assets/preview-home.jpg" width="200" alt="Home com destaques e ofertas" />
  <img src="./assets/preview-detail.jpg" width="200" alt="Detalhe de uma oferta" />
  <img src="./assets/preview-dark.jpg" width="200" alt="Home no modo escuro" />
  <img src="./assets/preview-wishlist.jpg" width="200" alt="Favoritos no modo escuro" />
</p>

---

## 🎯 Sobre o App

O **Ofertas do Zeh** é um app de vitrine de ofertas voltado ao consumidor final. O usuário navega promoções curadas, filtra por categoria, salva favoritos na nuvem e acessa o link de afiliado direto na loja (Shopee, Amazon, Mercado Livre).

O app é parte de um ecossistema maior que inclui um backend NestJS com motor de automação para Instagram e dashboard administrativo.

---

## ⚙️ Destaques de Engenharia

### UX & Performance
- **Paginação infinita** com TanStack Query (useInfiniteQuery)
- **Atualização Otimista** na Wishlist — coração muda instantaneamente, API sincroniza em background com rollback automático em caso de erro
- **Pull-to-refresh** com timestamp "Atualizado há X min"
- **Skeleton loading** nos cards enquanto dados carregam

### Dark Mode
- 3 opções: Claro, Escuro, Sistema (detecta via useColorScheme)
- Persistência com AsyncStorage
- ThemeContext global — todas as telas reativas

### Autenticação
- AuthContext com SecureStore (expo-secure-store)
- Interceptor Axios injeta Bearer token automaticamente
- Fluxo: Login → Registro → "Continuar sem login" (guest browsing)
- Perfil na tela de Ajustes com logout
- Sessão resiliente: abrir o app sem internet não desloga (o token só é descartado quando a API o recusa com 401/403), e um login que falha no meio não deixa token salvo

### Deep Linking
- Scheme nativo: `zehofertasapp://offer/:id`
- Integração com Instagram Stories via página de redirect HTTPS
- Botão voltar inteligente (router.canGoBack → Home)

### Favoritos (Wishlist)
- WishlistContext com array de IDs em memória
- Toggle otimista com rollback
- Uma carga de favoritos que termina depois do logout é descartada (não vaza os favoritos da conta anterior)
- Tab dedicada com FlatList e EmptyState
- Requer autenticação — redireciona pra login se não logado

### Busca
- SearchBar com debounce (3+ caracteres)
- Histórico de pesquisas persistido com AsyncStorage (últimas 10)
- Overlay de pesquisas recentes ao focar no input
- Delete individual ou limpar tudo

### Product Analytics (PostHog)
- Rastreamento automático de telas via `usePathname` + `posthog.screen()`
- Eventos de conversão: `offer_clicked` com store, preço e categoria
- Engagement: `wishlist_toggled` (added/removed), `offer_reported`
- Funil de onboarding: `onboarding_completed` vs `onboarding_skipped` (com slide_index)
- Identificação de usuário após login (`posthog.identify`) e reset no logout
- Graceful degradation: sem `EXPO_PUBLIC_POSTHOG_API_KEY`, app funciona sem analytics

### Onboarding
- 3 slides animados (FlatList horizontal paginada) exibidos apenas na primeira abertura
- Persistência via AsyncStorage — nunca aparece novamente após "Começar" ou "Pular"
- Bypass automático no RootLayout via `useEffect` com `router.replace`

### Push Notifications (preparado)
- Captura de Expo Push Token via expo-notifications
- Envio automático ao backend após autenticação
- Canal Android configurado com vibração e cor do tema

---

## 🏗️ Tech Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | React Native + Expo SDK 55 |
| Navegação | Expo Router (file-based) |
| Estado | TanStack Query (React Query) + Context API |
| HTTP | Axios |
| Estilização | StyleSheet.create nativo + Theme Context |
| Ícones | @expo/vector-icons (Ionicons) |
| Imagens | expo-image (contentFit) |
| Auth | expo-secure-store + JWT |
| Storage | AsyncStorage (tema, histórico de busca) |
| Notificações | expo-notifications + expo-device |
| Analytics | PostHog (posthog-react-native) |

---

## 📱 Telas

| Tela | Descrição |
|------|-----------|
| Home | Carrossel de destaques + grid de ofertas + filtros por categoria + busca |
| Categorias | Listagem de ofertas por categoria |
| Favoritos | Ofertas salvas pelo usuário (requer auth) |
| Ajustes | Dark Mode toggle + perfil + logout |
| Detalhe | Imagem, preço, descrição, botão de compra, coração, reportar oferta |
| Login | Email + senha + "Continuar sem login" |
| Registro | Nome + email + senha + confirmação |
| Onboarding | 3 slides com ícones, dots de progresso, "Pular" e "Começar" (só na 1ª abertura) |

---

## 🚀 Como Rodar

### Pré-requisitos
- Node.js 20.19.4+ (exigência do React Native 0.83; o CI usa o 22)
- Emulador Android, simulador iOS ou celular com build de desenvolvimento
- O backend [zeh-ofertas-hub](https://github.com/JoseBaptistaSjr/zeh-ofertas-hub) rodando localmente (o README dele sobe tudo com Docker, sem keys de terceiros)

### Setup

```bash
# 1. Clone
git clone https://github.com/JoseBaptistaSjr/zeh-ofertas-app.git
cd zeh-ofertas-app

# 2. Instale
npm install

# 3. Configure (ajuste EXPO_PUBLIC_API_URL se não usar o emulador Android)
cp .env.example .env

# 4. Rode
npx expo start
```

### Qualidade e testes

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint (config do Expo), falha com qualquer aviso
npm test            # Jest + Testing Library: 24 testes
```

O CI roda os três a cada PR. Os testes cobrem os contexts de autenticação e favoritos com as dependências nativas mockadas (SecureStore, PostHog, push) e incluem os cenários de falha: sem internet, token recusado, API caindo no meio do favoritar, logout durante uma carga.

### Build

```bash
# APK de desenvolvimento
eas build --platform android --profile development

# APK de preview (sem dev client — deep link funciona)
eas build --platform android --profile preview

# Bundle de produção (Play Store)
eas build --platform android --profile production
```

---

## 📁 Estrutura

```
app/
├── _layout.tsx              # RootLayout (Auth + Theme + Query providers)
├── (auth)/
│   ├── _layout.tsx          # Redirect se autenticado
│   ├── login.tsx
│   └── register.tsx
├── (tabs)/
│   ├── _layout.tsx          # 4 tabs: Home, Categorias, Favoritos, Ajustes
│   ├── index.tsx            # Home
│   ├── categories.tsx
│   ├── wishlist.tsx
│   └── settings.tsx
├── onboarding.tsx           # Onboarding (3 slides, primeira abertura)
├── offer/
│   └── [id].tsx             # Detalhe (deep link target)
└── category/
    └── [slug].tsx

components/
├── OfferCard.tsx            # Card com coração de favorito
├── FeaturedBanner.tsx       # Carrossel horizontal
├── CategoryChip.tsx         # Filtro em pílula
├── SearchBar.tsx            # Input com foco/blur handlers
├── EmptyState.tsx
└── OfferCardSkeleton.tsx

contexts/
├── AuthContext.tsx           # JWT + SecureStore
├── ThemeContext.tsx          # Dark Mode
└── WishlistContext.tsx       # Optimistic toggle

hooks/
├── useOffers.ts             # Infinite query
├── useFeaturedOffers.ts     # Featured query
├── useOffer.ts              # Single offer
├── useOffersByCategory.ts
├── useWishlistOffers.ts     # Wishlist query
├── useSearchHistory.ts      # AsyncStorage
├── useOnboarding.ts         # AsyncStorage first-launch
└── useTheme.ts              # Color scheme

services/
├── api.ts                   # Axios + auth + wishlist + push
└── pushNotifications.ts     # Expo push token

constants/
└── theme.ts                 # Light + Dark palettes
```

---

## 🧭 Como desenvolvi

Primeiro projeto completo que construí sozinho, junto com o [backend](https://github.com/JoseBaptistaSjr/zeh-ofertas-hub). O processo foi o mesmo nos dois: [`CLAUDE.md`](./CLAUDE.md) como fonte da verdade das convenções, uma branch por mudança com PR e CI, e o [Claude Code](https://claude.ai/code) como copiloto, com o design aprovado por mim antes e cada PR revisado por mim antes do merge. A história completa, incluindo a revisão de segurança, está no [README do backend](https://github.com/JoseBaptistaSjr/zeh-ofertas-hub#-como-desenvolvi).

No app, o que mais ensinou foi escrever os testes que faltavam. Eles revelaram três bugs que nenhum uso normal mostrava:

- **Abrir o app sem internet deslogava o usuário de vez**: qualquer falha ao carregar o perfil apagava o token salvo.
- **Login pela metade**: se o perfil falhava logo após o login, a tela mostrava erro, mas o token ficava salvo e o app entrava sozinho na próxima abertura.
- **Favoritos da conta anterior**: sair da conta enquanto os favoritos carregavam fazia a resposta atrasada reaparecer na sessão deslogada.

Cada correção entrou junto com o teste que falhava antes dela.

---

## 🎨 Identidade Visual

| Token | Light | Dark |
|-------|-------|------|
| Primary | `#6B21A8` | `#7C3AED` |
| Accent | `#FACC15` | `#FACC15` |
| Background | `#F5F5F7` | `#0F1117` |
| Surface | `#FFFFFF` | `#1A1D27` |
| Text | `#1A202C` | `#E2E8F0` |

---

## 📝 Licença

Projeto privado — uso pessoal e portfólio.

---

Desenvolvido por **José Baptista Jr** — [GitHub](https://github.com/JoseBaptistaSjr)
