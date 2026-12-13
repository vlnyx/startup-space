# 📘 StartupSpace

> *Крос-платформний робочий простір для командної роботи над стартап-проєктами у стилі Linear + Notion із підтримкою Web PWA, нативного десктопу та real-time синхронізації.*

---

## 👤 Автор

- **ПІБ**: Микулик Валентина Андріївна
- **Група**: ФЕІ-32с
- **Керівник**: Демків Лідія, кандидат фізико-математичних наук, доцент
- **Дата виконання**: 13.12.2026

---

## 📌 Загальна інформація

- **Тип проєкту**: Крос-платформний вебзастосунок (Web PWA) + нативний десктопний застосунок (Photino.NET)
- **Мови програмування**: C#, TypeScript
- **Фреймворки / Бібліотеки**: ASP.NET Core (.NET 10), Entity Framework Core, PostgreSQL 16, SignalR, React 19, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query, Zustand, @dnd-kit, Recharts, Photino.NET, xUnit, NSubstitute, Docker, Nginx

---

## 🧠 Опис функціоналу

- 🔐 **Авторизація та безпека**: реєстрація, вхід, вихід, JWT Access Token (у пам'яті Zustand) + HttpOnly Refresh Token Cookie з механізмом rotation, хешування паролів через BCrypt.
- 🛡️ **Рольова модель (RBAC)**: розмежування прав доступу в межах стартапу — `Founder` (повний контроль), `Member` (робота із задачами, Roadmap, Canvas, Docs), `Mentor` (перегляд і коментування).
- 🚀 **Робочі простори стартапів (Workspaces)**: створення кількох проєктів, швидке перемикання, приєднання команди за 8-значним інвайт-кодом, крос-платформне завантаження логотипа (`Path.Combine`).
- 📋 **Трекер задач (Kanban + List View)**: 5-колонкова Kanban-дошка з drag-and-drop (`@dnd-kit`), оптимістичним оновленням UI, дробовим позиціюванням (`double Position`), табличним виглядом, фільтрами, пошуком і коментарями.
- 🗺️ **Roadmap & Milestones**: планування ключових етапів релізу з дедлайнами (зберігаються в UTC, відображаються в локальному часі) та автоматичним перерахунком відсотка виконаних задач.
- 📊 **Дашборд прогресу (Overview)**: поточна стадія стартапу, загальний % виконання, графік розподілу задач за статусами (`Recharts`), найближчий Milestone, «Мої активні задачі» та жива стрічка активності (`ActivityLogs`).
- 🧩 **Інтерактивний Lean Canvas**: класична 9-блочна бізнес-модель стартапу у 5-колонковій CSS Grid сітці з інлайн-редагуванням та експортом у **PDF** (альбомна орієнтація через `@media print`) і **Markdown (`.md`)**.
- 📝 **Docs Hub**: база знань стартапу на базі Markdown із перемикачем режимів `Preview` / `Edit` (`remark-gfm`) та друком у PDF.
- 🌐 **Публічне Read-Only посилання (Investor / Mentor Link)**: генерація безпечного посилання `/share/:token` для перегляду Lean Canvas і Roadmap без авторизації та без розкриття приватних даних команди.
- ⚡ **Real-time колаборація (SignalR)**: миттєва синхронізація змін між усіма відкритими клієнтами та індикатор онлайн-присутності учасників у хедері.
- ⌨️ **Command Palette (`Ctrl+K` / `Cmd+K`)**: швидка навігація, пошук задач/документів, створення задач і перемикання світлої/темної теми з клавіатури.
- 📶 **PWA Offline-режим**: кешування статики через Service Worker і даних через TanStack Query, верхній банер «Немає з'єднання — режим перегляду (дані з кешу)» із блокуванням мутацій без мережі.
- 🖥️ **Нативний десктоп (Photino.NET)** та **контейнеризація (Docker Compose)**: запуск усього стеку однією командою та автоматична перевірка збірки й xUnit-тестів на Linux і Windows через GitHub Actions CI.

---

## 🧱 Опис основних класів / файлів

| Клас / Файл | Призначення |
| :--- | :--- |
| `backend/src/StartupSpace.Api/Program.cs` | Точка входу ASP.NET Core API: DI, EF Core, автоміграції, `DbSeeder`, JWT, SignalR, Swagger, `/health`, CORS |
| `backend/src/StartupSpace.Api/Middleware/GlobalExceptionHandler.cs` | Глобальна обробка винятків у стандартизованому форматі ProblemDetails (RFC 7807) |
| `backend/src/StartupSpace.Api/Hubs/WorkspaceHub.cs` | SignalR Hub для real-time синхронізації подій (`WorkspaceChanged`) та онлайн-присутності (`PresenceChanged`) |
| `backend/src/StartupSpace.Infrastructure/Persistence/AppDbContext.cs` | Контекст бази даних EF Core (PostgreSQL), конфігурація зв'язків та індексів |
| `backend/src/StartupSpace.Infrastructure/Persistence/DbSeeder.cs` | Автоматичне наповнення порожньої БД демо-акаунтами та тестовим стартапом «PulseAI» |
| `backend/src/StartupSpace.Application/Auth/AuthService.cs` | Реєстрація, авторизація, генерація та rotation Refresh-токенів |
| `backend/src/StartupSpace.Application/Workspaces/WorkspaceAccessService.cs` | Перевірка прав доступу RBAC (`Founder`, `Member`, `Mentor`) |
| `backend/src/StartupSpace.Application/Tasks/TaskService.cs` | CRUD задач, фільтрація, переміщення на Kanban із записом в `ActivityLogs`, коментарі |
| `backend/tests/StartupSpace.Tests/` | 4 набори xUnit-тестів (`MilestoneProgressTests`, `WorkspaceAccessTests`, `PublicShareServiceTests`, `RefreshTokenTests`) |
| `frontend/src/components/layout/AppShell.tsx` | Основний каркас інтерфейсу: адаптивний сайдбар, перемикач стартапів, онлайн-аватари, PWA Offline-банер |
| `frontend/src/hooks/useWorkspaceRealtime.ts` | Хук підключення до SignalR Hub та автоматичної інвалідації кешу TanStack Query |
| `frontend/src/pages/TasksPage.tsx` | Kanban-дошка (`@dnd-kit`) з оптимістичним оновленням, табличний List View та модалка деталей задачі |
| `frontend/src/pages/LeanCanvasPage.tsx` | 9-блочна сітка Lean Canvas з експортом у PDF та Markdown (`.md`) |
| `frontend/src/pages/DocsPage.tsx` | Markdown Docs Hub із режимами Preview / Edit та друком документа |
| `desktop/StartupSpace.Desktop/Program.cs` | Нативна десктопна оболонка на C# (Photino.NET), що відкриває клієнт у системному WebView |
| `docker-compose.yml` та `frontend/nginx.conf` | Оркестрація PostgreSQL, .NET API та Nginx reverse-proxy (єдиний origin для `/api`, `/hubs`, `/swagger`, `/health`) |
| `.github/workflows/ci.yml` | Крос-платформний CI-пайплайн GitHub Actions (матриця `ubuntu-latest` + `windows-latest` + React PWA Build) |

---

## ▶️ Як запустити проєкт "з нуля"

### 1. Встановлення інструментів

- **Docker Desktop** (із підтримкою `docker compose`) — достатньо для запуску всього проєкту
- **.NET 10 SDK** — для локального запуску тестів або нативного десктопу (Photino.NET)
- **Node.js 20+ (LTS)** та **Git** — для локальної розробки фронтенду

### 2. Клонування репозиторію

```bash
git clone https://github.com/vlnyx/startup-space.git
cd startup-space
```

### 3. Створення `.env` файлу

Скопіюйте шаблон змінних середовища у корінь проєкту:

```bash
cp .env.example .env
```

Вміст `.env`:

```env
POSTGRES_PASSWORD=postgres_dev_password
JWT_SECRET=super-secret-dev-key-at-least-32-chars-long!
```

### 4. Запуск через Docker (рекомендовано — за 1 команду)

```bash
docker compose up --build
```

Під час старту автоматично застосуються міграції EF Core, а `DbSeeder` створить демо-акаунти та готовий стартап **«PulseAI — AI-помічник для студентів»**.

- **Вебзастосунок (PWA):** http://localhost:3000
- **Swagger UI (API Docs):** http://localhost:3000/swagger
- **Health Check (API + PostgreSQL):** http://localhost:3000/health
- **Публічне демо-посилання (без авторизації):** http://localhost:3000/share/11111111-2222-3333-4444-555555555555

#### Демо-акаунти (створюються автоматично)

| Роль | Email | Пароль | Права доступу |
| :--- | :--- | :--- | :--- |
| **Founder** | `founder@demo.dev` | `Demo1234!` | Повний контроль, налаштування воркспейсу, публічне посилання |
| **Member** | `dev@demo.dev` | `Demo1234!` | Створення та редагування задач, Roadmap, Lean Canvas і Docs |
| **Mentor** | `mentor@demo.dev` | `Demo1234!` | Режим перегляду та коментування задач |

### 5. Запуск xUnit-тестів та нативного десктопу (опціонально)

```bash
# Запуск 11 юніт-тестів бізнес-логіки
cd backend
dotnet test StartupSpace.sln --verbosity normal

# Запуск нативного десктопного вікна Photino.NET (при запущеному Docker)
cd ..
dotnet run --project desktop/StartupSpace.Desktop
```

---

## 🔌 API приклади

### 🔐 Авторизація

**POST `/api/auth/login`**

```json
{
  "email": "founder@demo.dev",
  "password": "Demo1234!"
}
```

**Response (200 OK + HttpOnly Cookie `refreshToken`):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "8a4f2c10-...",
    "email": "founder@demo.dev",
    "fullName": "Олена Ковальчук",
    "roleTitle": "CEO & Co-Founder"
  }
}
```

---

### 📋 Задачі (Tasks)

**GET `/api/workspaces/{workspaceId}/tasks?status=InProgress&priority=High`**

Отримати список задач воркспейсу з фільтрацією.

**POST `/api/workspaces/{workspaceId}/tasks`**

```json
{
  "title": "Зверстати лендінг MVP",
  "descriptionMarkdown": "Підготувати адаптивну головну сторінку",
  "status": "Todo",
  "priority": "High",
  "tags": ["Frontend", "MVP"]
}
```

**PATCH `/api/workspaces/{workspaceId}/tasks/{id}/move`**

```json
{
  "status": "Done",
  "position": 1500
}
```

---

### 🌐 Публічне посилання та ProblemDetails (RFC 7807)

**GET `/api/public/workspaces/{token}`** (`[AllowAnonymous]`)

Повертає безпечний `PublicWorkspaceDto` (назва, слоган, стадія, Lean Canvas, Milestones із прогресом). При недійсному або вимкненому токені повертає стандартизовану відповідь **404 ProblemDetails**:

```json
{
  "title": "Resource Not Found",
  "status": 404,
  "detail": "Public workspace link is invalid or disabled.",
  "instance": "/api/public/workspaces/invalid-id"
}
```

---

## 🖱️ Інструкція для користувача

1. **Авторизація**:
   - Відкрийте `http://localhost:3000` (або запустіть десктопну версію `StartupSpace.Desktop`).
   - Увійдіть за демо-акаунтом (`founder@demo.dev` / `Demo1234!`) або зареєструйте новий профіль.

2. **Навігація та робочі простори**:
   - У лівому сайдбарі перемикайтеся між стартапами, створюйте нові або приєднуйтеся до команди за інвайт-кодом.
   - Натисніть `Ctrl + K` (або кнопку пошуку) для миттєвого переходу між розділами, пошуку задач/документів, створення задачі чи зміни теми (`Dark` / `Light`).

3. **Робота з модулями**:
   - **Overview**: переглядайте прогрес проєкту, графік розподілу задач, власні активні задачі та стрічку дій команди. Для `Founder` доступна кнопка **«Поділитися проєктом»** (налаштування публічного посилання) та редагування профілю стартапу.
   - **Tasks**: перетягуйте картки між колонками на Kanban-дошці або перемикайтеся у табличний режим `List`, клікайте на картку для редагування та коментування.
   - **Roadmap**: створюйте етапи (`Milestones`) і відстежуйте автоматичний прогрес виконання прив'язаних задач.
   - **Lean Canvas**: заповнюйте 9 блоків бізнес-моделі через `+`, експортуйте результат кнопками **«Експорт .md»** або **«Зберегти як PDF»**.
   - **Docs**: створюйте Markdown-документи, перемикайте `Preview` / `Edit` та друкуйте у PDF.

---

## 📷 Приклади / скриншоти

- Дашборд Overview (темна та світла теми + графік розподілу задач)
- Kanban-дошка та List View (Tasks)
- Дорожня карта (Roadmap & Milestones)
- Інтерактивний Lean Canvas (9 блоків)
- База знань Docs Hub (Markdown Preview)
- Публічна сторінка для інвесторів (`/share/:token`)
- Нативний десктопний застосунок (Photino.NET)
- Зелений білд GitHub Actions CI (`ubuntu-latest` + `windows-latest`)

---

## 🧪 Проблеми і рішення

| Проблема | Рішення |
| :--- | :--- |
| Конфлікт `SameSite=Lax` для HttpOnly Refresh Cookie та WebSockets SignalR між різними портами | Налаштовано Nginx reverse-proxy у `docker-compose.yml`, який об'єднує фронтенд, `/api` та `/hubs` на єдиному origin (`http://localhost:3000`) |
| Передача JWT-токена у SignalR WebSocket-з'єднаннях | Налаштовано `JwtBearerEvents.OnMessageReceived` у `Program.cs` для зчитування токена з query string `?access_token=` на маршруті `/hubs` |
| Помилка збірки Docker (`NETSDK1064`) через копіювання локальних папок Windows `bin/` та `obj/` | Додано `.dockerignore` у `backend/` та `frontend/` для виключення локальних артефактів збірки |
| Блідий сірий текст при друці в PDF із темної теми | У `index.css` додано блок `@media print` із примусовою світлою схемою, чорним кольором тексту (`#000000`) та `@page { size: landscape; }` |
| Робота застосунку без інтернету (PWA Offline) | Додано `vite-plugin-pwa` (Service Worker), налаштовано кеш TanStack Query (`staleTime: 60s`, `gcTime: 1h`) та банер `useOnlineStatus` із блокуванням мутацій |

---

## 🧾 Використані джерела / література

- [ASP.NET Core Documentation (Microsoft Learn)](https://learn.microsoft.com/en-us/aspnet/core/)
- [Entity Framework Core Documentation](https://learn.microsoft.com/en-us/ef/core/)
- [ASP.NET Core SignalR Documentation](https://learn.microsoft.com/en-us/aspnet/core/signalr/introduction)
- [React & TypeScript Documentation](https://react.dev/)
- [Tailwind CSS & shadcn/ui Documentation](https://ui.shadcn.com/)
- [TanStack Query & dnd-kit Documentation](https://tanstack.com/query/latest)
- [Photino.NET Documentation](https://www.tryphotino.io/)
- [Docker Compose & Nginx Documentation](https://docs.docker.com/compose/)
- [RFC 7807 — Problem Details for HTTP APIs](https://datatracker.ietf.org/doc/html/rfc7807)

---

## Screenshots

### Дашборд Overview (із графіком задач)
![Overview Dashboard](screenshots/overview.png)

### Kanban-дошка та Real-time присутність (SignalR)
![Kanban Board](screenshots/kanban.png)

### Дорожня карта (Roadmap & Milestones)
![Roadmap](screenshots/roadmap.png)

### Інтерактивний Lean Canvas
![Lean Canvas](screenshots/lean-canvas.png)

### База знань (Docs Hub)
![Docs Hub](screenshots/docs.png)

### Публічне посилання для інвесторів (Read-Only)
![Public Investor Link](screenshots/public-share.png)

### Крос-платформний CI (GitHub Actions: Linux + Windows)
![GitHub Actions CI](screenshots/github-actions.png)