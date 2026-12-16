# Riko dizayn tizimi

Riko mini ilovasi uchun yagona qoidalar. Yangi ekran yoki komponent qo'shishdan oldin shu faylni o'qing.

## Uslub
- iOS uslubidagi guruhlangan ro'yxatlar, yumaloq kartalar, yumshoq soyalar.
- Agent ekranida ko'k gradient "hero" va maskot; Pro sahifalarida binafsha.
- Riko'ning o'z maskoti (`public/mascot.*`, `components/Mascot.jsx`). Boshqa brendlarning logotipi yoki personaji ishlatilmaydi.

## Ranglar (`src/styles.css`, `:root` va `[data-theme="dark"]`)
| Token | Vazifasi |
|---|---|
| `--bg` | sahifa foni |
| `--card`, `--card-2` | kartalar, bosilgan holat |
| `--text`, `--hint` | asosiy va ikkinchi darajali matn |
| `--line`, `--fill` | ajratgich, segment/chip foni |
| `--blue` | asosiy harakat (tugma, faol tab) |
| `--violet` | Pro va to'lov |
| `--green`, `--red` | muvaffaqiyat, xavfli harakat |
| `--glass`, `--glass-line` | shisha (tab bar, sarlavha, toast) |

Rangni to'g'ridan-to'g'ri yozmang, tokendan foydalaning: shunda qorong'i rejim o'zi ishlaydi.
Tema Telegram'ning `colorScheme` qiymatiga ergashadi (`src/theme.js`).

## Ikonkalar
- Faqat `lucide-react`. Emoji interfeys ikonkasi sifatida ishlatilmaydi (foydalanuvchi matni va bot xabarlari bundan mustasno).
- Ro'yxatdagi ikonka: `<Icon as={Globe} tone="blue" />`. Tonlar: blue, green, orange, violet, pink, cyan, yellow, red, gray, indigo (`components/ui.jsx`).

## Komponentlar
- `Group` + `Cell`: har qanday ro'yxat.
- `Screen`: ustki ekran (orqaga tugmasi + shisha sarlavha).
- `Sheet`: pastdan chiqadigan oyna.
- `toast(text, 'success' | 'error' | 'info')`: `alert()` o'rniga.
- `await confirmSheet({ title, ok, danger })`: `confirm()` o'rniga.
- `Skeleton`: yuklanayotgan ro'yxat (spinner o'rniga).

## Harakat (motion)
- Ustki ekran: o'ngdan siljib kiradi (`.enter`), tab: yumshoq paydo bo'ladi (`.tab-page`).
- Bosilganda tugma 0.97 ga kichrayadi. Egri chiziq: `--ease`.
- `prefers-reduced-motion` yoqilsa animatsiyalar o'chadi.

## Qulaylik
- Bosiladigan joy kamida 40-44px.
- Klaviatura uchun ko'rinadigan fokus (`:focus-visible`).
- Ikonka bilan tugmalarga `aria-label`.
- Telegram xavfsiz hududlari: `--safe-top`, `--safe-bottom`.
