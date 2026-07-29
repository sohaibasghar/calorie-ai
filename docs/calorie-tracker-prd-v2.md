# PRD v2 — AI Photo Calorie Tracker

**Owner:** Sohaib
**Status:** Draft v2.1 — supersedes v1
**Changes from v2.0 (this revision):** monorepo dropped — `app/` and `backend/` are fully independent projects, no `packages/`, no shared code · bare React Native CLI + React Navigation replaces Expo + Expo Router · OpenAI is the vision provider · PostgreSQL + TypeORM replaces Drizzle/Prisma · barcode scanning cut · offline sync cut (cache-first reads only) · API contract shared by OpenAPI codegen instead of a shared package
**Stack:** React Native 0.86 (bare CLI) · React Navigation · TanStack Query v5 · NestJS 11 · PostgreSQL + TypeORM · Redis/BullMQ · Cloudinary · OpenAI vision

---

## 0. Milestone numbering — one correction

You've asked for the starter kit as "P1," but v1 of this PRD already used Phase 1 to mean *a working calorie tracker*. Two different things sharing a name will corrupt your spec-kit feature numbering within a week.

Renumbering:

| Milestone | Contents |
|---|---|
| **M0 — Foundation** | Starter kit. Auth, navigation, shell, API client, query layer, design system, CI. No product features. |
| **M1 — Logging & Tracking** | Manual entry, food catalog, photo analysis, correction loop, stats. (Old "Phase 1") |
| **M2 — Body Metrics & Planning** | Weight, BMI, BMR/TDEE, deficit planning. (Old "Phase 2") |

M0 is infrastructure. It ships nothing a user values, which is precisely why it needs a hard scope boundary — starter kits are where solo projects go to die, endlessly polished because polishing them feels productive. Timebox it and move on.

---

## 1. Product Requirements (unchanged from v1)

Sections 1, 2, 4, 6, 7 and 8 of PRD v1 stand as written. The parts that matter most and must not be renegotiated when the platform changed:

- **100% accuracy is not achievable from a single photo.** Invisible oils, unrecoverable depth, density variation by preparation. Dietitians land ±20–25%. Targets are MAPE ≤ 22% on calories, ≤ 30% user correction rate.
- **The LLM never produces the calorie number.** Vision model → structured JSON only. Resolver → nutrition DB match. Calculator → deterministic arithmetic. This survives the platform change untouched because it lives entirely server-side.
- **M2 safety rails are non-negotiable.** Calorie floors (1200/1500 and never below BMR), deficit capped at 25% of TDEE, refuse plans targeting BMI < 18.5, 18+ only, no restriction-rewarding copy.
- **Exact-value logging ships before photo analysis.** A trustworthy product before AI enters the loop. With barcode cut, that path is now **manual entry + kitchen-scale gram entry against the food catalog** — it still ships first, and it still remains available afterwards.

### Two scope cuts, and what they cost

**Barcode scanning is cut.** Consequence: packaged food is logged by name search plus a gram amount instead of a scan. This is materially slower for the packaged-food case and it removes the most accurate, lowest-effort logging path in the product. It also means no camera code lands in M1 until the photo feature, so `react-native-vision-camera` arrives with `004-photo-upload`, not before. The trustworthy-before-clever ordering still holds via manual entry, but with less of a margin — manual gram entry is exact only if the user actually weighs the food. Recommend revisiting after M1 ships; the library is the same one the photo path already pulls in, so the incremental cost later is small.

**Offline sync is cut.** Consequence: logging requires connectivity. Reads still render instantly from a persisted cache, but a write attempted on a subway or in a basement fails and must be retried by the user. Every failed write MUST surface an explicit, retryable error — never a silent drop, never an optimistic row that vanishes on next launch. No SQLite, no write queue, no client-wins conflict rule to reason about.

---

## 2. Two independent projects — the structure on disk

There is no monorepo, no workspace, no shared package. `app/` and `backend/` are independently installed, built, tested, versioned, and deployed. Neither imports from the other. Neither has a path alias reaching across the boundary.

```
CalorieAI/
├── app/                    # React Native 0.86 (bare CLI). Own package.json, own node_modules.
├── backend/                # NestJS 11 + PostgreSQL/TypeORM. Own package.json, own node_modules.
├── docs/                   # this PRD
└── .specify/               # constitution, templates, specs
```

Each side runs its own toolchain from its own directory:

```bash
npm install                                       # root: husky only, once
cd app     && npm install && npm run ios          # or: npm run android
cd backend && npm install && npm run start:dev
```

The one file at the root that belongs to neither project is `package.json`, and it contains husky and nothing else — `core.hooksPath` is a single repository-level git setting, so two husky installations cannot both own it. See §7.1.

Independence is a hard rule, not a default. Concretely prohibited:

- Any `import` in `app/` resolving into `backend/`, and vice versa.
- A workspace field or Turborepo config that couples install or build.
- A `tsconfig` `paths` entry pointing outside the project root.
- A build, test, or lint script in the root `package.json`.

**Version control: one repository at the root.** A single git repo at `CalorieAI/` tracks everything — `app/`, `backend/`, `docs/`, `.specify/`. Not submodules, not two repos. The nested `backend/.git` (empty — zero commits) has been removed, so backend source is tracked as ordinary files rather than as a gitlink.

Independence is a *build and import* boundary, not a version-control one. One repo means a contract change and its consumer land in reviewable sequence in the same history, which is exactly what §3.1's snapshot workflow needs. Two repos would add a cross-repo coordination problem to the one problem the split is meant to solve.

Ignore rules stay layered: `app/.gitignore` and `backend/.gitignore` own their own build artifacts (`node_modules`, `Pods`, `dist`, `.gradle`, `DerivedData`); the root `.gitignore` carries only cross-project noise and the `.env` rules. Nothing regenerable is committed, with two deliberate exceptions — `app/openapi.json` and `app/src/lib/api/generated.ts` (§3.1), which are committed on purpose so the app builds without a backend checkout.

### What the old `packages/core` held, and where each piece went

Dropping the shared package moves work; it doesn't delete it. Each item needs a named home:

| Was in `packages/core` | New home | Duplicated? |
|---|---|---|
| API request/response zod schemas | `backend/src/contracts/**` — sole authority | No. `app/` consumes generated types (§3.1) |
| Vision output schema | `backend/src/analysis/contracts/**` | No. Server-only; never reaches the client |
| Nutrition math (grams × per-100g, aggregation) | `backend/src/shared/nutrition/**` is authoritative | Yes, partially — see below |
| M2 formulas + safety rail validators | `backend/src/body-metrics/**` | Yes, deliberately — see below |
| Domain enums (meal type, log source, confidence) | Generated into `app/src/lib/api/generated.ts` from the OpenAPI enum | No |

**The server is the authority for every computed number.** Totals, macros, BMR, TDEE, and deficit targets are computed server-side and sent to the client. The client does not recompute them to display them.

**Two deliberate duplications**, both narrow and both test-covered on each side:

1. **Portion re-computation in the confirmation UI.** When the user drags the portion slider, the new total must appear at 60fps without a round trip. That is `grams × per_100g` arithmetic living in `app/src/domain/nutrition/`. The server recomputes authoritatively on save; a mismatch is a bug and the server value wins.
2. **M2 safety rail validators.** The client MUST refuse to render an unsafe target even if the API returns one. That means the floors, the 25% deficit cap, and the BMI 18.5 refusal exist in `app/src/domain/planning/` as well as in the backend.

To stop these two from drifting, the test vectors are a **plain JSON fixture duplicated byte-for-byte in both projects** — `backend/test/fixtures/safety-rails.vectors.json` and `app/src/domain/planning/__fixtures__/safety-rails.vectors.json` — and each side has a unit test asserting every vector. A CI step diffs the two files and fails if they differ. That's the cheapest available substitute for shared code: the *implementations* are independent, the *expected behaviour* is not.

Nothing else gets duplicated. If a third duplication candidate appears, that's the signal to reconsider this decision, not to add a third copy.

---

## 3. Mobile Architecture — layer model

Your requirement is that business logic be independent of UI. Concretely, that means four layers below the screen, each with one job:

```
┌──────────────────────────────────────────────────────────┐
│ Screens (src/screens/, src/features/*/screens/)          │
│   Layout and composition only. Imports exactly ONE       │
│   feature hook. No axios, no services, no query hooks.   │
├──────────────────────────────────────────────────────────┤
│ Feature hooks (src/features/x/hooks/)                    │
│   The orchestration layer. Composes query hooks +        │
│   services, owns local UI state, exposes a flat          │
│   interface: { data, isLoading, error, actions }.        │
├──────────────────────────────────────────────────────────┤
│ Query hooks (src/features/x/api/)                        │
│   TanStack Query only. Fetch, cache, invalidate,         │
│   optimistic updates. No business rules.                 │
├──────────────────────────────────────────────────────────┤
│ Services (src/features/x/services/, src/domain/)         │
│   Pure TypeScript. NO React imports. Business rules,     │
│   calculations, transformations, validation.             │
├──────────────────────────────────────────────────────────┤
│ API client (src/lib/api/)                                │
│   Axios instance, interceptors, typed endpoint fns.      │
└──────────────────────────────────────────────────────────┘
```

**The enforceable test:** open any screen file. If it imports anything other than a feature hook, shared UI components, and types, the boundary has leaked. This is mechanically lintable — see the constitution's import rules.

**Why services must not import React:** it's not purity for its own sake. A service with no React import can be tested in milliseconds under the plain-node jest project, no renderer, no providers, no mocks. The moment `useMemo` sneaks into your calorie calculator, testing it requires a component tree, and code that's expensive to test stops being tested. The nutrition math is exactly the code you cannot afford to be under-tested.

### Directory layout

```
app/
├── android/  ios/               # committed native projects (bare CLI)
├── index.js  App.tsx
├── openapi.json                 # snapshot pulled from backend; input to codegen
└── src/
    ├── navigation/              # §5
    ├── features/
    │   └── <feature>/
    │       ├── api/             # TanStack Query hooks
    │       ├── hooks/           # orchestration — the screen's single import
    │       ├── services/        # pure TS, feature-specific
    │       ├── components/      # feature-local presentation
    │       └── screens/
    ├── domain/                  # pure TS, cross-feature
    │   ├── nutrition/           # portion arithmetic (see §2)
    │   └── planning/            # M2 safety rails + fixtures (see §2)
    ├── lib/
    │   ├── api/
    │   │   ├── generated.ts     # ← codegen output, never hand-edited
    │   │   ├── client.ts        # axios instance + interceptors
    │   │   └── endpoints/       # typed endpoint fns
    │   ├── query/               # client, MMKV persister, lifecycle managers
    │   └── storage/             # mmkv.ts, keychain.ts
    ├── components/ui/           # react-native-reusables base set
    ├── theme/                   # design tokens
    └── store/                   # zustand — auth session, pending analyses, theme
```

### 3.1 The API contract — OpenAPI codegen, not a shared package

Backend zod schemas are the single authority. The flow:

```bash
# backend — emits the spec from nestjs-zod + Swagger
npm run openapi:emit          # → backend/openapi.json

# app — regenerates types from the spec
npm run api:types             # reads app/openapi.json → src/lib/api/generated.ts
```

`app/openapi.json` is a committed snapshot, copied in from the backend (or fetched from staging) as a deliberate, reviewable step. `src/lib/api/generated.ts` is produced by `openapi-typescript` and is **also committed** — so the app builds with no network and no backend checkout, and so a contract change shows up as a readable diff in the app's PR.

CI on `app/` runs `npm run api:types` and then `git diff --exit-code src/lib/api/generated.ts`. Drift becomes a red build, not a runtime `undefined`.

This is the whole reason the codegen path beats hand-written mirror types: the mirror types compile fine while being wrong. The generated ones can't be wrong about the snapshot, and the snapshot's age is visible in git.

### Example: the shape this produces

```ts
// src/features/meal-logging/services/portion.service.ts
// Pure. No React. Trivially testable.
export function applyPortionMultiplier(
  entry: MealEntry, multiplier: number
): MealEntry { /* ... */ }

export function recomputeMealTotals(entries: MealEntry[]): MealTotals { /* ... */ }

// src/features/meal-logging/api/useMeal.ts
// Query layer only.
export function useMeal(mealId: string) {
  return useQuery({ queryKey: ['meal', mealId], queryFn: () => api.meals.get(mealId) });
}

// src/features/meal-logging/hooks/useMealConfirmation.ts
// Orchestration. The screen's single import.
export function useMealConfirmation(mealId: string) {
  const { data: meal, isLoading } = useMeal(mealId);
  const [draft, setDraft] = useState<MealDraft | null>(null);
  const save = useSaveMeal();

  const adjustPortion = useCallback((entryId: string, multiplier: number) => {
    setDraft(d => d && recomputeMealTotals_withAdjustment(d, entryId, multiplier));
  }, []);

  return { meal: draft ?? meal, isLoading, adjustPortion, swapItem, save: () => save.mutate(draft) };
}

// src/features/meal-logging/screens/MealConfirmScreen.tsx
// Presentation only.
export function MealConfirmScreen({ route }: MealConfirmScreenProps) {
  const { meal, isLoading, adjustPortion, save } = useMealConfirmation(route.params.id);
  if (isLoading) return <MealSkeleton />;
  return <MealConfirmView meal={meal} onAdjust={adjustPortion} onSave={save} />;
}
```

The screen has no idea whether data came from network or cache, and the portion math can be tested without rendering anything.

---

## 4. Mobile Stack Selection

Bare React Native CLI. **No Expo, no Expo modules, no `expo-*` package anywhere in `app/package.json`** — the native projects are committed and managed directly with CocoaPods and Gradle.

| Concern | Choice | Rationale |
|---|---|---|
| Framework | **React Native 0.86, bare CLI** | Already on disk with committed `android/`/`ios/`. New Architecture is default at this version |
| Navigation | **React Navigation v7** — `native-stack` + `bottom-tabs` + `drawer` | Needs `react-native-screens` + `react-native-gesture-handler`. Type-safe param lists |
| Server state | **TanStack Query v5** | Persisted to MMKV for cache-first reads |
| Client state | **Zustand** | Only for genuine global UI state: auth session, pending-analysis set, theme. Do not duplicate server state here |
| HTTP | **Axios** | Interceptors for auth refresh and error normalization |
| API types | **openapi-typescript** | §3.1. Dev dependency only |
| Styling | **NativeWind v4** | Tailwind you already know from Next.js. Works on bare RN via the babel/metro plugins |
| Components | **react-native-reusables** | shadcn/ui pattern for RN — copy-paste, you own the code. Matches your design-fidelity concerns better than a black-box library |
| Icons | **lucide-react-native** on **react-native-svg** | Typed components that take a `color` prop, so an icon is fed a semantic token rather than a literal. Chosen over `react-native-vector-icons` because that needs font assets linked and named glyph strings; this is also what react-native-reusables assumes |
| Lists | **@shopify/flash-list** | History thumbnail grids will jank on FlatList |
| Images | **react-native-fast-image** | Disk+memory cache. Critical for an image-heavy app (this is the `expo-image` replacement) |
| Fast KV | **react-native-mmkv** | Query persister backing store; far faster than AsyncStorage |
| Tokens | **react-native-keychain** | Keychain/Keystore (the `expo-secure-store` replacement) |
| Camera | **react-native-vision-camera** | Arrives with `004-photo-upload`, not before. Barcode is cut, so no scanner config needed now |
| Image compress | **@bam.tech/react-native-image-resizer** | Resize to 1024px before upload |
| Connectivity | **@react-native-community/netinfo** | Feeds TanStack `onlineManager` and the offline banner |
| Charts | **victory-native XL** (Skia) or **react-native-gifted-charts** | Former is prettier; latter is simpler to get running |
| Animation | **react-native-reanimated** | Portion slider, sheet transitions. Already a React Navigation / NativeWind dependency |
| Forms | **react-hook-form + zod** | Client-side input validation only; the server revalidates |
| Push | **@react-native-firebase/messaging** + **notifee** | Analysis-complete fallback. Needs real Firebase config on both platforms |
| Env | **react-native-dotenv** | Babel plugin — no Gradle/xcconfig/scheme edits, so the committed native projects stay untouched. §7.2 |
| Testing | **jest, two projects** — `node` env for `src/domain` + services, `react-native` preset for components (+ `@testing-library/react-native`) | One runner, two configs. The fast project covers the important code |
| Lint / format | **ESLint 9 flat config + Prettier 3 + lint-staged**, plus **eslint-plugin-boundaries** | §7.1. The boundaries plugin is what makes Principle I a build failure instead of a review comment |

**UI library note:** I'd rank the realistic options as react-native-reusables + NativeWind (best if you want control and Tailwind familiarity), Tamagui (best if you want a compiler-optimized design system and may add web later), gluestack-ui v2 (fastest to assemble, less distinctive), React Native Paper (most complete, but everything looks like Material). Given your stated interest in design fidelity, the first.

**Bare-RN tax you should budget for.** Each of vision-camera, reanimated, screens, gesture-handler, MMKV, keychain, and Firebase needs a native install step — `pod install`, sometimes a Gradle or `MainApplication.kt` touch, and for Firebase a `google-services.json` / `GoogleService-Info.plist` per environment. Expo config plugins would have automated this. You've traded that automation for direct control of the native projects; the cost is real but one-time per library.

### Setup steps people skip and then debug for a day

**Wire TanStack Query's managers to React Native lifecycle.** They default to browser events that don't exist here, so without this, refetch-on-focus and offline pausing silently do nothing:

```ts
// src/lib/query/setup.ts
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';

onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(state => setOnline(!!state.isConnected))
);

AppState.addEventListener('change', status =>
  focusManager.setFocused(status === 'active')
);
```

**Axios refresh needs a mutex.** Five concurrent 401s must trigger one refresh, not five. Queue the failed requests, refresh once, replay the queue. Without this, a token expiring while three screens are mounted logs the user out.

**Persist the query cache, not the mutations.** With offline sync cut, `PersistQueryClientProvider` over an MMKV persister gives cache-first reads. Do **not** persist the mutation cache — a resumable mutation queue is the offline feature that was explicitly descoped, and half-implementing it produces writes that replay days later.

---

## 5. Navigation — protected routes, drawer + tabs

React Navigation, three-state auth switch at the root, Tabs nested inside Drawer.

**The tab bar stays on screen everywhere inside the shell**, including on the drawer's own destinations. That requires them to be *tab routes hidden from the bar* rather than sibling drawer screens: a drawer screen replaces the tab navigator, so the bar unmounts with it. The drawer therefore holds one screen — the tab navigator — and a custom `drawerContent` that navigates into the nested routes. FR-018 is unaffected; "which navigator owns a screen" and "where it is offered" are separate questions.

The cost, stated so nobody rediscovers it: these are tab routes, so leaving Settings returns to the previously focused tab rather than unwinding a push.

```
src/navigation/
├── RootNavigator.tsx        # auth status switch: loading | authenticated | anonymous
├── AuthStack.tsx            # SignIn, SignUp, ForgotPassword
├── AppDrawer.tsx            # holds TabNavigator + custom content offering the six occasional routes
├── DrawerMenuButton.tsx     # header button; the drawer is otherwise invisible to a tab user
├── TabNavigator.tsx         # every signed-in screen. In the bar: Today | Stats | Capture | Profile
│                            # hidden from the bar: Settings, Goals, Food Database, Export, Help, Sign Out
├── MealModal.tsx            # meal/:id — presented modally, outside tabs
└── types.ts                 # ParamList types for every navigator
```

**Sidebar vs tabs — decide what goes where now**, or you'll end up with the same items in both, which reads as indecision. Tabs are for the four things done daily: Today, Stats, Capture, Profile. Drawer is for the occasional: Settings, Goals, Food Database, Export, Help, Sign Out.

**Guard implementation.** Conditional navigator rendering, not imperative redirects — with a third `loading` state so you don't flash the sign-in screen during token restoration:

```tsx
// src/navigation/RootNavigator.tsx
export function RootNavigator() {
  const status = useAuthStore(s => s.status);   // 'loading' | 'authenticated' | 'anonymous'

  if (status === 'loading') return <SplashScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {status === 'authenticated' ? (
          <>
            <Stack.Screen name="App" component={AppDrawer} />
            <Stack.Screen name="MealConfirm" component={MealModal}
                          options={{ presentation: 'modal' }} />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

Rendering the two branches conditionally means there is no reachable route to sign-in while authenticated and no back gesture out of the auth stack — the property Expo Router's route groups gave for free. The three-state status matters either way: a boolean gives you a visible sign-in flash on every cold start.

**Deep links** need explicit `linking` config here rather than falling out of the file tree. Define it once in `RootNavigator` alongside the param lists.

---

## 6. Backend Architecture (NestJS 11)

### Modular monolith, feature modules

One deployable, internally partitioned by domain — not by layer. `MealsModule`, not `ControllersModule`.

```
backend/src/
├── main.ts
├── app.module.ts
├── swagger.ts                   # document builder — separate from main.ts, see below
├── config/                      # env schema, validation, ConfigModule
├── contracts/                   # ← zod schemas: the API contract authority (§3.1)
├── shared/
│   └── nutrition/               # grams × per_100g, confidence bands, aggregation
├── common/                      # filters, guards, interceptors, decorators, pipes
├── database/                    # everything persistence, in one place
│   ├── data-source.ts           # standalone; the CLI loads this, not the app
│   ├── database.module.ts
│   ├── entities/                # ALL entities, each extending base.entity.ts
│   └── migrations/
├── integrations/                # adapters — the outside world
│   ├── identity/                # google-identity.adapter.ts
│   ├── mail/                    # nodemailer.adapter.ts
│   ├── vision/                  # openai.adapter.ts
│   ├── nutrition/               # usda.adapter.ts, openfoodfacts.adapter.ts
│   ├── storage/                 # cloudinary.adapter.ts
│   └── queue/                   # BullMQ
├── scripts/                     # emit-openapi.ts
└── <feature>/                   # NestJS resource style, one folder per feature
    ├── auth/
    │   ├── auth.module.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── dto/
    │   └── ports/               # interfaces the feature needs from outside
    ├── users/
    ├── health/
    ├── meals/
    ├── food-catalog/
    ├── analysis/                # the vision pipeline + worker
    ├── stats/
    └── body-metrics/            # M2
```

**No `infrastructure/`, and no `domain/`/`application/`/`presentation/` subfolders.** A feature is a flat NestJS resource: controller, service, module, `dto/`, plus `ports/` where it depends on an external system. This was changed during `001-foundation` and the constitution amended to match (3.1.0).

**Ports are for things that get swapped, not for the database.** Services inject TypeORM repositories directly with `@InjectRepository`; a repository interface over a single database is indirection with no payoff. Ports are reserved for the vision provider, nutrition providers, storage, mail, and external identity — the systems §7's A/B requirement and `008-eval-harness` actually need to substitute.

**`swagger.ts` is separate from `main.ts` on purpose.** `main.ts` calls `void bootstrap()` at module scope, so anything importing from it starts the server — which made `openapi:emit` fail trying to bind a port while writing a file.

### PostgreSQL + TypeORM

- **DataSource** in `database/data-source.ts`, exported standalone so the TypeORM CLI can use it for migrations without booting Nest.
- **`synchronize: false` in every environment, including dev.** Non-negotiable — schema changes are migrations, generated with `typeorm migration:generate` and reviewed. `synchronize: true` will eventually drop a column of real user data.
- **All entities live in `database/entities/`**, each extending `base.entity.ts`, which supplies `id`, `created_at`, and `updated_at`. One place to read the whole schema. Each module still declares the tables it owns via `TypeOrmModule.forFeature`, so centralising the files does not make every table everyone's business.
- **`@Entity` classes are persistence models.** Services inject their repositories directly; there is no repository port. See the ports note above for why the database is exempt.
- **Read every generated migration before committing it.** The two things TypeORM cannot express — a functional index and enabling an extension — are added by hand and marked `HAND-ADDED`, so a later regeneration does not silently drop them. `001-foundation` lost a case-insensitive email index twice this way.
- **`migration:generate` must report "no changes" on an up-to-date schema.** A migration that churns — re-setting an identical default on every id — is a defect, not noise to tolerate: it trains reviewers to stop reading generated SQL, which is the one habit this whole approach depends on.
- **Money-free, but precision matters anyway:** all nutrition quantities as `numeric`, never `float`. Read them back through a transformer to `number` at a defined precision so totals are reproducible.
- **Migrations run as a deploy step**, not on app boot. Two instances booting concurrently must not race the migration table.

### The patterns that earn their keep

**1. Ports & Adapters (Hexagonal) — the important one.**

Declare the interface in the feature that needs it, implement it under `integrations/`:

```ts
// analysis/ports/vision.port.ts
export abstract class VisionPort {
  abstract detect(imageUrl: string, opts: DetectOptions): Promise<VisionResult>;
}
```

`OpenAIVisionAdapter` implements it. The application service depends only on `VisionPort`.

With OpenAI as the single provider, the port is doing narrower work than in v2.0 — but it still earns its place, because PRD §7's A/B requirement is now **model-versus-model within OpenAI** (model id, prompt version, detail/resolution setting, structured-output mode) rather than vendor-versus-vendor. The eval harness needs to swap those per request; the port is what makes that a config change. It's also the seam for a second vendor later without touching application code. Same treatment for `NutritionPort` and `StoragePort` (the latter is your Cloudinary → R2 migration hedge).

**OpenAI specifics that belong in the adapter, nowhere else:**
- Structured output — request a JSON schema response format so detection results are parse-guaranteed, and validate against the zod vision schema anyway. A schema-conformant hallucination is still possible; an unparseable response should not be.
- The pinned model id lives in config and is **recorded on every `inference_runs` row**. Never read "the latest model" implicitly; a silent provider-side model change is an unattributable accuracy regression.
- Retries with backoff for 429/5xx, a hard request timeout, and per-request token/cost capture.
- Images go to OpenAI as a signed, short-lived URL or as base64 — either way the client-supplied URL is never forwarded (see constitution XI).

**2. Pipeline pattern for inference.**

PRD §3's four stages should be four composable, independently testable classes, not one 300-line service method:

```
DetectStep → ResolveStep → CalculateStep → PersistStep
```

Each takes and returns a context object. This directly enables the eval harness: run `DetectStep` alone against 500 labelled photos and measure food-ID accuracy without touching a database. If detection and resolution are tangled in one method, your eval program never gets built, and then accuracy never improves.

**3. Repository pattern.** Abstract data access behind the domain ports described above. Keeps TypeORM out of application services and makes them testable with in-memory fakes.

**4. Domain events.** `MealAnalyzedEvent` → daily summary recalculation, cache invalidation, WS push, correction-flywheel logging. Four side effects that shouldn't be hardcoded into the analysis flow. NestJS `EventEmitterModule` is sufficient.

**5. Strategy + Factory** for runtime model/prompt selection (per-user A/B bucketing, per-request override for evals).

**6. Guards, interceptors, exception filters** — `JwtAuthGuard`, a cost-tracking interceptor writing to `inference_runs`, and a global exception filter mapping domain errors to HTTP codes with a stable error shape the mobile client can switch on.

**Explicitly skipping CQRS.** `@nestjs/cqrs` is available and this app doesn't need it. Command/query separation at the service level, without the bus and handler ceremony, gets you the clarity at a fraction of the file count. Revisit only if read and write models genuinely diverge.

**Validation:** `nestjs-zod`, with DTOs derived from the `src/contracts/**` schemas. Those same schemas produce the Swagger document that produces the app's types (§3.1), so one definition drives validation, docs, and the client.

---

## 7. M0 — Starter Kit Scope

Hard boundary. Everything here, nothing more.

**Repo** — ✅ done except where noted
- ✅ `app/` and `backend/` install and build independently; the root `package.json` holds husky and nothing else
- ✅ Nested `backend/.git` removed; one repo at the root
- ✅ ESLint 9 flat config + Prettier 3 + lint-staged per project, with the constitution's boundaries encoded as lint rules (§7.1)
- ✅ Husky at the root dispatching to each project's lint-staged
- ✅ Env config on both sides — zod-validated at boot in `backend`, validated at startup in `app`, `.env.example` committed with drift guards (§7.2)
- ✅ Strict TS on both sides, `noUncheckedIndexedAccess` on
- ✅ GitHub Actions: two jobs, one per project, each running `npm run verify`; the app job additionally asserts `generated.ts` is up to date, and a third job diffs the duplicated safety-rail fixture (§2)
- ✅ `.specify/` initialised with constitution committed

### 7.1 Lint and format — where the constitution is mechanically enforced

Each project owns its toolchain. Same tools, same `.prettierrc`, separately installed and separately versioned. Prettier is the only formatter; `eslint-config-prettier` sits last in both configs and `eslint-plugin-prettier` is deliberately not used, so lint reports rule violations rather than whitespace and stays fast.

Scripts are identical on both sides: `lint` / `format:check` never write, `lint:fix` / `format` do, and `verify` runs typecheck + lint + format:check + test as the pre-push gate. `--max-warnings 0` — a warning is a failure.

`.husky/pre-commit` is a dispatcher: it checks which project has staged files and runs that project's `lint-staged` in that project's directory. It lints nothing itself. Husky needs the git root; the linting does not. This is the one carve-out in the no-root-package.json rule, amended into the constitution rather than quietly ignored.

The rules that carry constitutional weight:

| Rule | Enforces |
|---|---|
| `boundaries/dependencies` | Principle I's four layers in `app/`; Principle VIII's inward dependencies in `backend/` |
| `boundaries/no-unknown-files` | a new directory under `src/` must declare which layer it is before its files lint |
| `no-restricted-imports` | no cross-project imports; no Expo in `app/`; no SDK in `backend` application/domain code; no axios or query hooks in screens; no React or I/O in the pure layer |
| `no-restricted-syntax` | `synchronize: true` is rejected outright (Principle IX) |

Most of these rules match no files yet — `app/src/` and the backend module tree land in `001-foundation`. They were written and **verified against throwaway fixtures now** so the first file in each layer is born inside the boundary. That verification was worth doing: three of the boundary rules were silently matching nothing on the first attempt.

Two `eslint-plugin-boundaries` traps, both of which produce a green build that enforces nothing:

- Element `pattern`s match the element's **folder** path. They must end in `/**`; a trailing `/**/*` demands one more path segment than the folder has, matches nothing, and the file falls through to a broader element — `src/lib/api/**/*` silently became `lib` rather than `api-client`.
- `settings['import/resolver'].node.extensions` must list `.ts`/`.tsx`. The default node resolver knows only `.js`/`.json`, so without it every internal import is reported as an unknown dependency instead of being checked.

### 7.2 Environment configuration

Both projects: `.env` gitignored, `.env.example` committed and authoritative for *which keys exist*. Neither starts without one, and both fail loudly rather than defaulting.

**Backend — validated at boot.** `src/config/env.schema.ts` is a zod schema covering runtime, database, redis, auth, mail, OpenAI and Cloudinary. `validateEnv` runs inside `ConfigModule.forRoot({ validate })`, so a bad value crashes startup with every problem listed at once instead of surfacing as an `undefined` three layers deep on the first request that needs it. Verified: booting with a 9-character `JWT_ACCESS_SECRET` produces `JWT_ACCESS_SECRET: Too small: expected string to have >=32 characters` and exits.

`ConfigService` returns the *parsed* object rather than raw `process.env`, so it is a whitelist — an unrelated host variable cannot be read through it. `.env` is ignored entirely when `NODE_ENV=production`; those values come from the deployment environment.

Two constitution points are encoded here rather than documented:
- There is **no `DATABASE_SYNCHRONIZE` key**, and a test asserts it never appears (Principle IX). The escape hatch does not exist to be reached for.
- `OPENAI_VISION_MODEL` is a required pinned id, never "latest" (Principle XI).

**App — validated at startup.** `react-native-dotenv` was chosen over `react-native-config` because it is a babel plugin: no Gradle, xcconfig or scheme edits, which keeps the committed native projects untouched and makes the whole thing verifiable here. `@env` is typed by `src/config/dotenv.d.ts`; `src/config/env.ts` is the only file that imports it; `readEnv` in `env.validation.ts` is pure and unit-tested. Per-environment builds select a file with `ENVFILE=.env.staging npm run android`.

Only three keys, all safe to read out of a decompiled APK (Principle XIII): `API_URL`, `APP_ENV`, `GOOGLE_WEB_CLIENT_ID`. The Google *web* client id is public by design — verification and account linking happen server-side.

Verified end to end: real values flow through babel from `.env`; `ENVFILE` switches files; a missing `.env` throws `Invalid app environment` naming each missing key and telling the reader to reset the bundler cache.

**Two traps worth knowing.** The declaration file is `dotenv.d.ts`, not `env.d.ts` — TypeScript treats a `foo.d.ts` sitting next to a `foo.ts` as that file's redundant declaration and drops it from the program, so `@env` silently fails to resolve. And `app/` deliberately has no `@types/node`: node's globals would win over React Native's, most visibly retyping `setTimeout` as `NodeJS.Timeout`. That is why the env drift check is a `scripts/*.mjs` node script rather than a jest test.

**Drift guards.** Adding an app key means editing `.env.example`, `dotenv.d.ts` and `ENV_KEYS` together; `npm run check:env` (in `verify`) fails if they disagree and also rejects any key or value matching `SECRET`, `PRIVATE_KEY` or `sk-…`. Backend has the equivalent as a spec comparing `.env.example` against the zod schema's keys, plus a check that `.env.example` itself satisfies the schema — so a new contributor copying it is not walked straight into a startup crash. Both guards were tested by deliberately introducing drift.

One caveat: `npm run test:e2e` boots `AppModule` and therefore needs a valid env. CI must `cp .env.example .env` or supply the variables.

**One upstream defect to track:** `@react-native/eslint-config@0.86.2` declares ESLint `^8 || ^9` support, but the `eslint-plugin-ft-flow` it bundles still calls `context.getAllComments()`, removed in ESLint 9 — linting any `.js` file crashes the whole run. `app/eslint.config.mjs` strips the Flow plugin and its two rules out of the imported config. Flow is React Native's own source-code concern, not this project's. Revisit when upstream bumps the plugin. Staying on ESLint 8 was the alternative and was rejected: it went EOL in October 2024.

**Backend**
- NestJS module layout from §6
- Postgres + TypeORM DataSource, `synchronize: false`, first migration; `users`, `auth_identities`, `refresh_tokens`
- Email/password (argon2id) + Google ID token verification. **No account linking** — see the clarification note below
- Access JWT (15min) + rotating refresh tokens, hashed at rest
- **No email verification flow** — see the clarification note below
- Rate limiting on registration, sign-in, and password reset
- Global exception filter with stable error shape; request logging; health endpoint
- Cloudinary signed-upload endpoint
- Swagger from zod schemas + `openapi:emit` script

**App**
- Native builds green on a physical iOS device and an Android device, dev/staging/prod config via `react-native-config`
- React Navigation tree from §5: auth switch, Drawer + Tabs, three-state guard, typed param lists
- Axios client: base config, auth interceptor with refresh mutex, error normalization
- TanStack Query: provider, MMKV persister (queries only), lifecycle managers wired (§4)
- `openapi.json` snapshot committed + `api:types` script producing `generated.ts`
- Zustand auth store + keychain token persistence, session restore on cold start
- NativeWind + two-layer design tokens (raw palette + semantic roles per appearance) + react-native-reusables base set (Button, Input, Card, Sheet, Toast, Skeleton) and the lucide icon set, aliased in `components/ui/icons.tsx` by meaning rather than by glyph
- Light and dark appearances across every screen including signed-out ones, with a light/dark/follow-device preference persisted per device and applied before first paint; React Navigation's theme and the status bar driven from the same tokens
- Error boundary, toast host, offline banner
- Auth screens: sign-in, sign-up, forgot password
- Placeholder screens for all four tabs and drawer items
- One reference vertical slice — the profile screen — implemented through all four layers as the pattern other features copy

**Clarification note — `001-foundation`, 2026-07-28.** `/clarify` on the foundation spec changed three things in this scope list, and `specs/001-foundation/spec.md` is authoritative where it and this PRD differ:

- **Email verification is removed entirely.** No verification message, link, or verified state; a new account has immediate, complete access. Accepted consequences: an address can be registered by somebody who does not own it, and a mistyped address makes that account permanently unrecoverable.
- **Identities are never linked.** One person holds exactly one identity, permanently. Signing in by the other route is refused with a message naming the correct one, rather than creating a second empty account.
- **Sign-up discloses that an address is already registered**; non-disclosure stays strict on the password-reset path, where it is actually achievable. Rate limiting is a requirement, not a footnote.

Also decided there, and reflected nowhere else in this PRD: **no accessibility baseline** and **no account deletion** in M0. Both are recorded in the spec as deliberate exclusions with their costs, and both are flagged as launch-blocking rather than deferred.

**Definition of done:** a new user signs up with email or Google on a physical device against staging, lands on the tab shell, kills and reopens the app, is still signed in, has their token refresh transparently, sees an offline banner in airplane mode, and CI is green on both projects.

**Explicitly not in M0:** any food, meal, camera, or nutrition code. No `react-native-vision-camera` install. If you find yourself building a food search "while you're in there," stop.

---

## 8. spec-kit Workflow

### Artifact mapping

spec-kit separates *what* from *how*, and this PRD spans both. Split it deliberately:

| spec-kit artifact | Source | Contains |
|---|---|---|
| `.specify/memory/constitution.md` | Companion file, in repo | Enforced principles — layer boundaries, LLM-never-computes rule, safety rails |
| `specs/NNN-x/spec.md` | PRD §1, §7 | User-facing behaviour, acceptance criteria. **No tech names** |
| `specs/NNN-x/plan.md` | PRD §3–6 | Stack, patterns, file layout — **stated per project, `app/` and `backend/` separately** |
| `specs/NNN-x/data-model.md` | PRD v1 §5.2 | Tables, relations, TypeORM entities |
| `specs/NNN-x/contracts/` | `backend/src/contracts` zod schemas | API contracts |
| `specs/NNN-x/tasks.md` | Generated | Ordered task list, tagged `[app]` / `[backend]` |

The discipline that makes spec-kit work: **keep tech out of `spec.md`.** "The user sees an estimate with a visible confidence indicator" belongs in spec.md. "Rendered via a NativeWind Badge component" belongs in plan.md. When implementation details leak into specs, `/plan` has nothing to decide and the specs become unreviewable by anyone but you.

### Feature slicing

Slice so each feature is independently shippable and small enough that `/tasks` produces 15–40 items, not 200. Barcode and offline sync are removed; everything after them renumbers:

```
001-foundation           # M0, §7. Large but one-time
002-food-catalog         # nutrition DB ingestion, search, manual + gram entry
003-daily-log            # today view, edit, delete
004-photo-upload         # capture, compress, Cloudinary, meal record
005-analysis-pipeline    # server-side: detect → resolve → calculate
006-meal-confirmation    # correction UI + flywheel capture
007-stats-dashboard      # daily/weekly/biweekly/monthly
008-eval-harness         # PRD §7 accuracy program
009-body-metrics         # M2
010-weight-planning      # M2 + all safety rails
```

Cut, and tracked as deferred rather than deleted: **barcode logging** (revisit after M1 — `react-native-vision-camera` is already in the tree by then) and **offline sync** (revisit only if failed-write telemetry justifies it).

`005` is backend-only, `006` is app-heavy. Splitting them means a failing vision provider doesn't block the correction UI work.

Because the projects are independent, most features produce **two PRs, backend first**: the backend PR lands the endpoint and emits the new `openapi.json`; the app PR pulls the snapshot in, regenerates types, and builds the UI. Sequence it that way in `tasks.md` — an app task blocked on an unbuilt endpoint is where the two-repo split actually costs you time.

`002-food-catalog` carries more weight than it did with barcode in scope: it is now the only exact-value logging path, so its search quality and gram-entry UX are M1's trust foundation, not a supporting feature.

Consider `008-eval-harness` a first-class feature, not a chore. PRD §7 is the difference between accuracy improving over time and plateauing at v1 forever — and it needs the pipeline steps from `005` to be independently invocable, which is why §6 insists on the pipeline pattern.

### Command sequence per feature

```bash
# once
specify init --here --ai claude
/constitution        # companion constitution, already committed
/speckit.checklist   # optional, generates review checklists

# per feature
/specify   <feature description, behaviour only>
/clarify   # answer the ambiguity questions — do not skip, this is where
           # bad assumptions get caught before they become code
/plan      <stack for this feature, per project>
/tasks
/analyze   # cross-artifact consistency check
/implement
```

Two notes from how this tends to go wrong:

**Don't skip `/clarify`.** It surfaces exactly the underspecified decisions that otherwise get silently guessed — timezone bucketing, what happens when detection returns zero items, whether a correction edits history or appends. Answering five questions beats debugging five wrong assumptions.

**Run `/analyze` before `/implement`** on anything touching `backend/src/contracts` or the duplicated domain code from §2. Contract drift between spec, schema, snapshot, and generated types is the failure mode the two-project split introduces, and `/analyze` catches it cheaply.

### Constitution enforcement

Your requirement that business logic stay out of components is not a PRD line item — it's a constitutional principle. Written in `spec.md` it gets read once; written in the constitution it's enforced on every generated task. Same for the LLM-never-computes-nutrition rule and the M2 safety floors. Those three are the ones you cannot let erode, so they go in the constitution and get backed by lint rules and tests, not prose.

---

## 9. Open Questions (updated)

1. Primary nutrition provider — Nutritionix licence vs USDA + manual regional curation. Unresolved from v1 and now blocking `002`, which matters more than before since it's the sole exact-entry path.
2. Which OpenAI model to pin for detection, and the eval budget to choose it — a cheaper model at higher correction rate may beat an expensive one on total cost of trust.
3. victory-native XL (Skia dependency, better output) vs gifted-charts (simpler)?
4. Barcode: confirm it's deferred rather than dropped, and pick the trigger for revisiting (packaged-food share of logs? manual-entry abandonment rate?).
5. Offline writes: what telemetry decides whether the cut was right? Suggest counting failed-write retries per user per week from M1.
6. Depth capture for volume estimation: still requires native Swift/Kotlin on both platforms. Defer past M1.
7. CodePush/OTA equivalent — with Expo Update gone, is `react-native-code-push` (or nothing) the policy for JS-only fixes outside store review?
