# Czy Ninka ma wodę? 💧

Lekka PWA do zarządzania domowym zapasem wody (i innych produktów) dla wspólnego gospodarstwa domowego. Next.js (App Router) + Supabase (Postgres, Auth, Realtime).

## Uruchomienie lokalnie

```bash
npm install
npm run dev
```

Appka wystartuje na `http://localhost:3210` (celowo nie na `:3000`, żeby nie kolidować z innymi projektami).

Wymagany plik `.env.local` (patrz `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

## Baza danych (Supabase)

Migracje SQL są w `supabase/migrations/`, uruchom je **w kolejności** w Supabase SQL editor (Dashboard → SQL Editor → wklej i uruchom każdy plik):

1. `0001_init.sql` — schemat, RLS, funkcje `apply_stock_change`, `create_household`, `join_household_via_invite`
2. `0002_realtime.sql` — włącza Supabase Realtime dla `product_stock`, `stock_operations`, `shopping_list_items`
3. `0003_v2.sql` — `undo_last_stock_operation`, `create_product`
4. `0004_security_fixes.sql` — poprawki z code review: usuwa dziurawą politykę dołączania do domku bez zaproszenia, jednorazowe kody zaproszeń, blokada cofania cofnięcia + sync listy zakupów przy undo, partial unique index przeciw duplikatom na liście zakupów, CHECK-i walidujące progi/nazwy/znak delty w bazie, dociągnięte RLS dla `shopping_list_items`

Alternatywnie, jeśli masz zainstalowane [Supabase CLI](https://supabase.com/docs/guides/cli) i podlinkowany projekt: `supabase db push`.

## Architektura (skrót)

- **Auth**: Supabase Auth, e-mail + hasło (rejestracja wymaga potwierdzenia e-mail zgodnie z domyślnymi ustawieniami Supabase)
- **Stan bieżący** vs **historia**: `product_stock` trzyma aktualną ilość, `stock_operations` to niezmienny log każdej zmiany. Każda zmiana idzie przez atomową funkcję `apply_stock_change` (Postgres, `SELECT ... FOR UPDATE`), więc dwa jednoczesne kliknięcia nigdy się nie zgubią
- **Realtime**: zmiany stanu synchronizują się między urządzeniami przez Supabase Realtime (`src/app/RealtimeListener.tsx`) — bez pollingu
- **RLS**: każda tabela domenowa filtrowana przez `is_household_member()`, więc dane jednego domku nigdy nie wyciekają do innego
- **PWA**: `public/manifest.json` + `public/sw.js` (cache'uje wyłącznie statyczne, niespersonalizowane assety — `/_next/static/`, `/icons/`, `/manifest.json`; nigdy stronę główną ani żadne dane z Supabase, żeby po wylogowaniu/zmianie konta nie pokazać danych poprzedniego użytkownika) + banner „dodaj do ekranu głównego" dla iOS Safari (`InstallPrompt.tsx`), bo iOS nie ma natywnego prompta instalacji

## Branding — ważna uwaga prawna

Wizualizacja butelki (`src/app/BottleIcon.tsx`) to **oryginalna, własna ilustracja** generycznej butelki wody gazowanej — celowo NIE kopiuje kształtu, etykiety ani logo Żywiec Zdrój. Repozytorium jest **publiczne** na GitHubie, więc użycie prawdziwego znaku towarowego/opakowania byłoby ryzykiem prawnym. Jeśli chcesz nawiązać mocniej do konkretnej marki, rozważ najpierw ustawienie repo jako prywatne.

## Status / roadmap

Zbudowane: auth, domki + zaproszenia kodem, wiele produktów, szybkie akcje (-1/+1/paczka/korekta), cofnięcie ostatniej zmiany, historia, lista zakupów (auto + ręczna), alerty (wibracja + dźwięk) przy stanie krytycznym, Realtime, PWA.

Odłożone świadomie na V2+: statystyki zużycia i przewidywanie końca zapasu (wymaga najpierw zebrania historii, żeby miały sens), web push (ograniczenia iOS — patrz `InstallPrompt.tsx`), skanowanie kodów kreskowych, widget, integracje głosowe.
