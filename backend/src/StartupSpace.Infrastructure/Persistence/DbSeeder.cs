using Microsoft.EntityFrameworkCore;
using StartupSpace.Domain.Entities;
using StartupSpace.Domain.Enums;

namespace StartupSpace.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, CancellationToken cancellationToken = default)
    {
        if (await db.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var passwordHash = BCrypt.Net.BCrypt.HashPassword("Demo1234!");
        var now = DateTime.UtcNow;

        var founder = new User
        {
            Email = "founder@demo.dev",
            PasswordHash = passwordHash,
            FullName = "Олена Ковальчук",
            RoleTitle = "CEO & Co-Founder",
            CreatedAtUtc = now.AddDays(-20)
        };

        var developer = new User
        {
            Email = "dev@demo.dev",
            PasswordHash = passwordHash,
            FullName = "Максим Бондаренко",
            RoleTitle = "Full-Stack Engineer",
            CreatedAtUtc = now.AddDays(-18)
        };

        var mentor = new User
        {
            Email = "mentor@demo.dev",
            PasswordHash = passwordHash,
            FullName = "Ігор Савченко",
            RoleTitle = "Startup Mentor & Advisor",
            CreatedAtUtc = now.AddDays(-15)
        };

        db.Users.AddRange(founder, developer, mentor);

        var workspace = new Workspace
        {
            Name = "PulseAI — AI-помічник для студентів",
            Tagline = "Персональний AI-навігатор навчання: конспекти з лекцій, флешкартки та підготовка до сесії за 5 хвилин",
            Stage = WorkspaceStage.Mvp,
            InviteCode = "PULSE202",
            PublicShareToken = Guid.Parse("11111111-2222-3333-4444-555555555555"),
            IsPublicEnabled = true,
            OwnerId = founder.Id,
            CreatedAtUtc = now.AddDays(-14)
        };

        db.Workspaces.Add(workspace);

        db.WorkspaceMembers.AddRange(
            new WorkspaceMember
            {
                WorkspaceId = workspace.Id,
                UserId = founder.Id,
                Role = WorkspaceRole.Founder,
                JoinedAtUtc = now.AddDays(-14)
            },
            new WorkspaceMember
            {
                WorkspaceId = workspace.Id,
                UserId = developer.Id,
                Role = WorkspaceRole.Member,
                JoinedAtUtc = now.AddDays(-13)
            },
            new WorkspaceMember
            {
                WorkspaceId = workspace.Id,
                UserId = mentor.Id,
                Role = WorkspaceRole.Mentor,
                JoinedAtUtc = now.AddDays(-10)
            }
        );

        // 3 Milestones з різним прогресом (100%, 50%, 0%)
        var milestoneAlpha = new Milestone
        {
            WorkspaceId = workspace.Id,
            Title = "Прототип та валідація ідеї",
            Description = "Проведення 20 інтерв'ю зі студентами та запуск базового парсера PDF-конспектів.",
            DueDateUtc = now.AddDays(-3),
            Status = MilestoneStatus.Completed
        };

        var milestoneMvp = new Milestone
        {
            WorkspaceId = workspace.Id,
            Title = "MVP Реліз (Закрита бета)",
            Description = "Генерація тестів за конспектами, інтервальне повторення та командні простори груп.",
            DueDateUtc = now.AddDays(10),
            Status = MilestoneStatus.Active
        };

        var milestoneLaunch = new Milestone
        {
            WorkspaceId = workspace.Id,
            Title = "Публічний запуск та монетизація",
            Description = "Підключення тарифу Pro, інтеграція з Google Calendar та реліз на Product Hunt.",
            DueDateUtc = now.AddDays(30),
            Status = MilestoneStatus.Planned
        };

        db.Milestones.AddRange(milestoneAlpha, milestoneMvp, milestoneLaunch);

        // 9 реалістичних задач у різних колонках Kanban
        var task1 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneAlpha.Id,
            AssigneeId = founder.Id,
            Title = "Провести 20 глибинних інтерв'ю зі студентами 1–4 курсів",
            DescriptionMarkdown = "Зібрати фідбек щодо форматів конспектів та основних болів під час сесії.",
            Status = WorkTaskStatus.Done,
            Priority = TaskPriority.High,
            Position = 1000,
            DueDateUtc = now.AddDays(-7),
            Tags = ["CustDev", "Research"],
            CreatedAtUtc = now.AddDays(-12)
        };

        var task2 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneAlpha.Id,
            AssigneeId = developer.Id,
            Title = "Реалізувати парсер PDF та DOCX лекцій із розбиттям на теми",
            DescriptionMarkdown = "Підтримка української та англійської мов, збереження структури заголовків.",
            Status = WorkTaskStatus.Done,
            Priority = TaskPriority.High,
            Position = 2000,
            DueDateUtc = now.AddDays(-4),
            Tags = ["Backend", "AI"],
            CreatedAtUtc = now.AddDays(-11)
        };

        var task3 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneMvp.Id,
            AssigneeId = developer.Id,
            Title = "Генерація інтерактивних тестів та флешкарток із конспекту",
            DescriptionMarkdown = "Використати LLM-пайплайн для створення 10 контрольних питань до кожного розділу.",
            Status = WorkTaskStatus.Done,
            Priority = TaskPriority.Urgent,
            Position = 3000,
            DueDateUtc = now.AddDays(-1),
            Tags = ["AI", "Core"],
            CreatedAtUtc = now.AddDays(-9)
        };

        var task4 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneMvp.Id,
            AssigneeId = founder.Id,
            Title = "Алгоритм інтервального повторення (Spaced Repetition)",
            DescriptionMarkdown = "Розрахунок дати наступного повторення картки залежно від впевненості відповіді.",
            Status = WorkTaskStatus.Done,
            Priority = TaskPriority.High,
            Position = 4000,
            DueDateUtc = now.AddDays(1),
            Tags = ["Product", "Algorithm"],
            CreatedAtUtc = now.AddDays(-8)
        };

        var task5 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneMvp.Id,
            AssigneeId = developer.Id,
            Title = "Експорт згенерованих шпаргалок і тез у компактний PDF",
            DescriptionMarkdown = "Зверстати шаблон у дві колонки для зручного друку перед екзаменом.",
            Status = WorkTaskStatus.Review,
            Priority = TaskPriority.Medium,
            Position = 1000,
            DueDateUtc = now.AddDays(3),
            Tags = ["Frontend", "PDF"],
            CreatedAtUtc = now.AddDays(-6)
        };

        var task6 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneMvp.Id,
            AssigneeId = developer.Id,
            Title = "Режим швидкого повторення перед парою (5-хвилинний бліц)",
            DescriptionMarkdown = "Мобільний свайп-інтерфейс для повторення ключових формул і визначень у транспорті.",
            Status = WorkTaskStatus.InProgress,
            Priority = TaskPriority.High,
            Position = 1000,
            DueDateUtc = now.AddDays(5),
            Tags = ["Frontend", "Mobile", "UI"],
            CreatedAtUtc = now.AddDays(-5)
        };

        var task7 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneMvp.Id,
            AssigneeId = founder.Id,
            Title = "Спільні папки академічної групи для обміну конспектами",
            DescriptionMarkdown = "Можливість поділитися підбіркою матеріалів за посиланням із одногрупниками.",
            Status = WorkTaskStatus.Todo,
            Priority = TaskPriority.Medium,
            Position = 1000,
            DueDateUtc = now.AddDays(8),
            Tags = ["Collaboration", "MVP"],
            CreatedAtUtc = now.AddDays(-4)
        };

        var task8 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneLaunch.Id,
            AssigneeId = founder.Id,
            Title = "Підключення студентської підписки Pro ($4.99/міс)",
            DescriptionMarkdown = "Інтеграція платіжного шлюзу та верифікація студентської пошти (.edu.ua).",
            Status = WorkTaskStatus.Todo,
            Priority = TaskPriority.Medium,
            Position = 2000,
            DueDateUtc = now.AddDays(18),
            Tags = ["Billing", "Business"],
            CreatedAtUtc = now.AddDays(-3)
        };

        var task9 = new TaskItem
        {
            WorkspaceId = workspace.Id,
            MilestoneId = milestoneLaunch.Id,
            AssigneeId = null,
            Title = "Синхронізація дедлайнів лабораторних із Google Calendar",
            DescriptionMarkdown = "Автоматичне створення нагадувань про підготовку за 2 дні до здачі роботи.",
            Status = WorkTaskStatus.Backlog,
            Priority = TaskPriority.Low,
            Position = 1000,
            DueDateUtc = now.AddDays(25),
            Tags = ["Integration", "API"],
            CreatedAtUtc = now.AddDays(-2)
        };

        db.Tasks.AddRange(task1, task2, task3, task4, task5, task6, task7, task8, task9);

        // Коментарі до задач
        db.TaskComments.AddRange(
            new TaskComment
            {
                TaskId = task5.Id,
                AuthorId = founder.Id,
                Content = "Перевірила PDF на прикладі конспекту з дискретної математики — формули відображаються чітко!",
                CreatedAtUtc = now.AddHours(-18)
            },
            new TaskComment
            {
                TaskId = task5.Id,
                AuthorId = mentor.Id,
                Content = "Раджу додати водяний знак з посиланням на PulseAI у футер безкоштовного PDF — це дасть органічний віральний ріст.",
                CreatedAtUtc = now.AddHours(-12)
            },
            new TaskComment
            {
                TaskId = task6.Id,
                AuthorId = developer.Id,
                Content = "Додав підтримку клавіатурних скорочень (Пробіл — перевернути картку, 1/2/3 — оцінити складність).",
                CreatedAtUtc = now.AddHours(-5)
            }
        );

        // Повністю заповнені всі 9 блоків Lean Canvas
        db.LeanCanvasItems.AddRange(
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Problem, Content = "Студенти витрачають години на структурування розрізнених фото, PDF і аудіо перед сесією", Order = 1, UpdatedAtUtc = now.AddDays(-10) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Problem, Content = "Пасивне перечитування конспектів дає низьке запам'ятовування матеріалу", Order = 2, UpdatedAtUtc = now.AddDays(-10) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Problem, Content = "Звичайні чат-боти галюцинують і не спираються строго на матеріали конкретного викладача", Order = 3, UpdatedAtUtc = now.AddDays(-10) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.CustomerSegments, Content = "Студенти бакалаврату та магістратури технічних і природничих спеціальностей", Order = 1, UpdatedAtUtc = now.AddDays(-10) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.CustomerSegments, Content = "Старости академічних груп, які систематизують матеріали для одногрупників (Early Adopters)", Order = 2, UpdatedAtUtc = now.AddDays(-10) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.UniqueValueProposition, Content = "Перетвори будь-яку лекцію у структурований конспект, флешкартки та пробний тест за 5 хвилин строго за твоїми матеріалами", Order = 1, UpdatedAtUtc = now.AddDays(-9) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Solution, Content = "RAG-пайплайн із прив'язкою кожної відповіді до конкретної сторінки конспекту", Order = 1, UpdatedAtUtc = now.AddDays(-9) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Solution, Content = "Автогенерація флешкарток та 5-хвилинних бліц-тестів перед парою", Order = 2, UpdatedAtUtc = now.AddDays(-9) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Solution, Content = "Спільні робочі простори для підготовки всією групою", Order = 3, UpdatedAtUtc = now.AddDays(-9) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Channels, Content = "Студентські Telegram-канали факультетів та профбюро університетів", Order = 1, UpdatedAtUtc = now.AddDays(-8) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.Channels, Content = "Віральний шеринг готових наборів карток та PDF-шпаргалок перед іспитами", Order = 2, UpdatedAtUtc = now.AddDays(-8) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.RevenueStreams, Content = "Freemium: до 5 лекцій на місяць безкоштовно", Order = 1, UpdatedAtUtc = now.AddDays(-8) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.RevenueStreams, Content = "Student Pro ($4.99/міс): безліміт конспектів, експорт у PDF та офлайн-доступ", Order = 2, UpdatedAtUtc = now.AddDays(-8) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.RevenueStreams, Content = "Груповий пакет (5+ студентів) зі знижкою 30% на семестр", Order = 3, UpdatedAtUtc = now.AddDays(-8) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.CostStructure, Content = "Витрати на LLM API та векторний пошук (ембедінги документів)", Order = 1, UpdatedAtUtc = now.AddDays(-8) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.CostStructure, Content = "Хмарний хостинг бекенду, PostgreSQL та об'єктного сховища", Order = 2, UpdatedAtUtc = now.AddDays(-8) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.KeyMetrics, Content = "Кількість створених наборів карток на одного активного студента (WAU)", Order = 1, UpdatedAtUtc = now.AddDays(-7) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.KeyMetrics, Content = "Конверсія з безкоштовного плану у Student Pro під час сесії", Order = 2, UpdatedAtUtc = now.AddDays(-7) },

            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.UnfairAdvantage, Content = "Накопичена база перевірених навчальних колод по курсах українських ЗВО", Order = 1, UpdatedAtUtc = now.AddDays(-7) },
            new LeanCanvasItem { WorkspaceId = workspace.Id, Section = LeanCanvasSection.UnfairAdvantage, Content = "Мережевий ефект усередині академічних груп через спільні простори", Order = 2, UpdatedAtUtc = now.AddDays(-7) }
        );

        // 2 Markdown-документи
        db.Documents.AddRange(
            new Document
            {
                WorkspaceId = workspace.Id,
                AuthorId = founder.Id,
                Title = "Результати CustDev-інтерв'ю зі студентами",
                ContentMarkdown = """
                    # Підсумки інтерв'ю зі студентами (20 респондентів)

                    Ми опитали студентів 2–4 курсів технічних факультетів щодо підготовки до колоквіумів та екзаменів.

                    ## Ключові висновки
                    - **85% респондентів** зберігають матеріали у хаосі: фотографії дошки в Telegram, PDF-презентації викладача та нотатки в зошиті.
                    - **Головний страх** при використанні звичайного ChatGPT — вигадані факти, які не збігаються з лекціями викладача.
                    - Найбільшу цінність студенти бачать у **швидкій самоперевірці за 15 хвилин до пари**.

                    > «Мені не потрібен ще один чат-бот. Мені потрібна кнопка, яка зробить 20 точних питань суто по моєму PDF-файлу з лекції».

                    ## Пріоритети на MVP
                    1. Сувора відповідь виключно за завантаженим файлом із цитуванням джерела.
                    2. Мобільний режим повторення карток у транспорті (PWA).
                    3. Експорт короткої шпаргалки у PDF.
                    """,
                UpdatedAtUtc = now.AddDays(-6)
            },
            new Document
            {
                WorkspaceId = workspace.Id,
                AuthorId = developer.Id,
                Title = "Архітектура та дорожня карта релізу MVP",
                ContentMarkdown = """
                    # Технічна специфікація PulseAI MVP

                    Застосунок побудовано за крос-платформною архітектурою з підтримкою десктопних і мобільних браузерів (PWA).

                    ## Стек та компоненти
                    | Компонент | Технологія | Призначення |
                    |---|---|---|
                    | Backend API | ASP.NET Core (.NET 10) | REST API, авторизація, бізнес-логіка |
                    | Real-time | SignalR | Синхронізація командних просторів і онлайн-присутності |
                    | Database | PostgreSQL 16 + EF Core | Зберігання проєктів, задач, Lean Canvas і документів |
                    | Frontend | React + TypeScript + Tailwind | Адаптивний інтерфейс у стилі Linear/Notion |

                    ## Критерії готовності до закритої бети
                    - [x] Авторизація та рольова модель (`Founder`, `Member`, `Mentor`)
                    - [x] Інтерактивна Kanban-дошка та Roadmap із прогресом
                    - [x] Заповнений Lean Canvas та публічне посилання для менторів
                    - [ ] Офлайн-режим PWA для перегляду конспектів без інтернету
                    """,
                UpdatedAtUtc = now.AddDays(-2)
            }
        );

        // Історія в ActivityLogs
        db.ActivityLogs.AddRange(
            new ActivityLog
            {
                WorkspaceId = workspace.Id,
                UserId = founder.Id,
                ActionType = "CreatedDocument",
                EntityTitle = "Результати CustDev-інтерв'ю зі студентами",
                CreatedAtUtc = now.AddDays(-6)
            },
            new ActivityLog
            {
                WorkspaceId = workspace.Id,
                UserId = developer.Id,
                ActionType = "MovedTask",
                EntityTitle = "Генерація інтерактивних тестів та флешкарток → Done",
                CreatedAtUtc = now.AddDays(-1)
            },
            new ActivityLog
            {
                WorkspaceId = workspace.Id,
                UserId = mentor.Id,
                ActionType = "CommentedTask",
                EntityTitle = "Експорт згенерованих шпаргалок і тез у компактний PDF",
                CreatedAtUtc = now.AddHours(-12)
            },
            new ActivityLog
            {
                WorkspaceId = workspace.Id,
                UserId = developer.Id,
                ActionType = "CommentedTask",
                EntityTitle = "Режим швидкого повторення перед парою (5-хвилинний бліц)",
                CreatedAtUtc = now.AddHours(-5)
            },
            new ActivityLog
            {
                WorkspaceId = workspace.Id,
                UserId = founder.Id,
                ActionType = "UpdatedShareLink",
                EntityTitle = "Public investor link enabled",
                CreatedAtUtc = now.AddHours(-2)
            }
        );

        await db.SaveChangesAsync(cancellationToken);
    }
}