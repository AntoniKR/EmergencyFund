# EmergencyFund
# 🛟 Подушка безопасности

Веб-приложение для учёта личных активов и планирования финансовой подушки безопасности.  
Помогает собрать запас на несколько месяцев расходов: считает общую сумму активов, прогресс к цели и показывает, через сколько месяцев цель будет достигнута.

![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791?logo=postgresql)
![License](https://img.shields.io/badge/license-MIT-green)

## Содержание

- [Что умеет](#-что-умеет)
- [Стек](#-стек)
- [Запуск](#-запуск)
- [API](#-api-кратко)
- [Архитектура](#-архитектура)
- [Скриншоты](#-скриншоты)
- [Планы](#-планы)
- [Лицензия](#-лицензия)

## ✨ Что умеет

- **Вклады и накопительные счета** — учёт суммы, ставки, срока и капитализации.  
  Расчёт дохода к концу срока: простые и сложные проценты, ежедневная / еженедельная / ежемесячная капитализация.
## ✨ Что умеет

- **Вклады и накопительные счета** — учёт суммы, ставки, срока и капитализации.  
  Расчёт дохода к концу срока (простые/сложные проценты, ежедневная/еженедельная/ежемесячная капитализация).
- **Валюта** — учёт сумм в валюте с пересчётом в рубли по актуальному курсу ЦБ РФ (с кешированием).
- **Металлы** — золото, серебро, платина, палладий: масса в граммах и стоимость по цене ЦБ.
- **Цель** — расходы в месяц × количество месяцев = целевая сумма.  
  Прогресс, остаток и срок достижения пересчитываются при каждом запросе.
- **Главная (Dashboard)** — общая сумма активов, диаграмма распределения по разделам, кольцо прогресса цели.
- **Аутентификация** — регистрация и вход по JWT; каждый пользователь видит только свои данные.
- **Аутентификация** — регистрация и вход по JWT, каждый пользователь видит только свои данные.

## 🧱 Стек

| Слой | Технологии |
|---|---|
| Бэкенд | C# / .NET 10, ASP.NET Core Web API, Entity Framework Core |
| БД | PostgreSQL (Npgsql) |
| Аутентификация | JWT Bearer, `PasswordHasher<T>` (PBKDF2) |
| Внешние данные | ЦБ РФ: `daily_json.js` (валюты), `xml_metall.asp` (металлы) |
| Кеш | `IMemoryCache` — курсы валют и металлов на 1–4 часа |
| Кеш | `IMemoryCache` (курсы валют и металлов — на 1–4 часа) |
| Фронтенд | Vanilla JS, HTML, CSS (без фреймворков) |
| Документация API | OpenAPI (Swagger) в Development |

## 🚀 Запуск

### Требования
- .NET 10 SDK
- PostgreSQL 14+

### 1. Клонировать репозиторий
```bash
git clone https://github.com/<your-username>/emergency-fund.git
cd emergency-fund
```

### 2. Настроить секреты (User Secrets)

Секреты **не** хранятся в репозитории — используй `dotnet user-secrets`:

```bash
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=emergencyPG;Username=postgres;Password=your_password"
dotnet user-secrets set "Jwt:Key" "your-super-secret-key-at-least-32-chars"
```

Несекретные значения (`Jwt:Issuer`, `Jwt:Audience`, `Jwt:LifetimeMinutes`, `DepositCalculation:DaysInYear`) уже лежат в `appsettings.json`.

### 3. Применить миграции
```bash
dotnet ef database update
```
Или в Package Manager Console:
```
PM> Update-Database
```

### 4. Запустить
```bash
dotnet run
```
Приложение откроется на `https://localhost:7096`.  
В Development доступен Swagger: `https://localhost:7096/swagger`.

## 🔌 API (кратко)

Все эндпоинты, кроме `/api/auth/*` и `/api/health`, требуют `Authorization: Bearer <token>`.

### Аутентификация
| Метод | Путь | Описание |
|---|---|---|
| POST | `/api/auth/register` | Регистрация (201 / 409) |
| POST | `/api/auth/login` | Вход, выдача JWT (200 / 401) |

### Вклады
| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/deposits` | Список вкладов и счетов |
| GET | `/api/deposits/{id}` | Один вклад |
| POST | `/api/deposits` | Создать вклад |
| POST | `/api/deposits/calculate` | Рассчитать доход без сохранения |
| PATCH | `/api/deposits/{id}` | Изменить название / сумму (сумму — только у счёта) |
| DELETE | `/api/deposits/{id}` | Удалить |

### Валюта
| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/currencies` | Список валют с суммой в рублях |
| POST | `/api/currencies` | Добавить валюту (курс из ЦБ) |
| PATCH | `/api/currencies/{id}` | Изменить сумму |
| DELETE | `/api/currencies/{id}` | Удалить |

### Металлы
| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/metals` | Список металлов |
| POST | `/api/metals` | Добавить металл (цена из ЦБ) |
| PATCH | `/api/metals/{id}` | Изменить массу |
| DELETE | `/api/metals/{id}` | Удалить |

### Цель
| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/goal` | Цель с прогрессом (404, если не задана) |
| PUT | `/api/goal` | Задать / заменить цель |
| DELETE | `/api/goal` | Удалить цель |

Полный контракт — в [`api-contract.md`](./api-contract.md).

## 🏗 Архитектура

```
EmergencyFund/
├── Controllers/          # HTTP-эндпоинты
├── Contracts/            # DTO запросов и ответов
├── Models/               # Доменные сущности (User, Deposit, Currency, Metal, Goal)
├── Repositories/         # Доступ к БД через EF Core
├── Services/             # Бизнес-логика
│   ├── Auth/             # Регистрация, вход, JWT
│   ├── Deposits/         # Вклады + DepositCalculator
│   ├── Currencies/       # Валюты + CurrencyCalculator (ЦБ)
│   ├── Metals/           # Металлы + MetalCalculator (ЦБ)
│   └── Goals/            # Цель + GoalCalculator
├── Options/              # Конфигурация (JwtOptions, DepositCalculationOptions)
├── ExceptionHandler/     # GlobalExceptionHandler, BusinessRuleException
└── wwwroot/              # Фронтенд (HTML, JS, CSS)
```

**Принципы:**
- **Сервисы** — бизнес-логика, не знают про HTTP.
- **Репозитории** — только доступ к БД, без бизнес-правил.
- **Калькуляторы** — изолированные расчёты: `DepositCalculator` / `GoalCalculator` (чистые функции), `CurrencyCalculator` / `MetalCalculator` (I/O + кеш).
- **Ошибки** — `BusinessRuleException` → 400 ProblemDetails; необработанные → 500 с `traceId`.
- **Кеш** — курсы ЦБ кешируются в `IMemoryCache`, чтобы не ходить в сеть на каждый запрос.

## 🖼 Скриншоты

> Замени пути на свои скриншоты в `docs/screenshots/`.

| Главная | Вклады |
|---|---|
| ![Dashboard](./docs/screenshots/dashboard.png) | ![Deposits](./docs/screenshots/deposits.png) |

| Валюты | Цель |
|---|---|
| ![Currencies](./docs/screenshots/currencies.png) | ![Goal](./docs/screenshots/goal.png) |

## 🗺 Планы

- [ ] Облигации — учёт и пересчёт в рубли
- [ ] История курсов валют и металлов (графики)
- [ ] Несколько целей (отпуск, дом, подушка)
- [ ] Экспорт отчёта в PDF / CSV
- [ ] Refresh-токены и отзыв токенов

## 📄 Лицензия

MIT — используйте свободно.

## 🙏 Благодарности

- [ЦБ РФ](https://www.cbr.ru/) — открытые данные по курсам валют и металлов
- [cbr-xml-daily.ru](https://www.cbr-xml-daily.ru/) — JSON-зеркало курсов валют
