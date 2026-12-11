import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Calendar, Flag, Lock, Moon, Rocket, Sun } from "lucide-react";
import { formatLocalDate } from "@/lib/date";
import { useTheme } from "@/hooks/useTheme";
import type {
  LeanCanvasItemDto,
  LeanCanvasSection,
  MilestoneStatus,
  PublicWorkspaceDto,
} from "@/types/models";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const SECTION_LABELS: Record<LeanCanvasSection, { title: string; subtitle: string }> = {
  Problem: { title: "1. Problem", subtitle: "Проблема клієнтів" },
  Solution: { title: "4. Solution", subtitle: "Ключове рішення" },
  KeyMetrics: { title: "8. Key Metrics", subtitle: "Ключові метрики" },
  UniqueValueProposition: { title: "3. Unique Value Proposition", subtitle: "Унікальна цінність" },
  UnfairAdvantage: { title: "9. Unfair Advantage", subtitle: "Конкурентна перевага" },
  Channels: { title: "5. Channels", subtitle: "Канали залучення" },
  CustomerSegments: { title: "2. Customer Segments", subtitle: "Цільові сегменти" },
  CostStructure: { title: "7. Cost Structure", subtitle: "Структура витрат" },
  RevenueStreams: { title: "6. Revenue Streams", subtitle: "Потоки доходів" },
};

const MILESTONE_VARIANTS: Record<MilestoneStatus, "secondary" | "default" | "outline"> = {
  Planned: "secondary",
  Active: "default",
  Completed: "outline",
};

function PublicCanvasCard({
  section,
  items,
  className = "",
}: {
  section: LeanCanvasSection;
  items: LeanCanvasItemDto[];
  className?: string;
}) {
  const meta = SECTION_LABELS[section];
  return (
    <div className={`flex flex-col rounded-xl border bg-card p-3.5 shadow-xs ${className}`}>
      <div className="mb-2">
        <h3 className="text-xs font-semibold text-foreground">{meta.title}</h3>
        <p className="text-[11px] text-muted-foreground">{meta.subtitle}</p>
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed py-3 text-[11px] text-muted-foreground">
            Не вказано
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-md border bg-muted/35 px-2.5 py-1.5 text-xs leading-relaxed break-words"
            >
              {item.content}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function PublicWorkspacePage() {
  const { token } = useParams<{ token: string }>();
  const { theme, toggleTheme } = useTheme();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-workspace", token],
    enabled: Boolean(token),
    retry: false,
    queryFn: async () => {
      const res = await axios.get<PublicWorkspaceDto>(`/api/public/workspaces/${token}`);
      return res.data;
    },
  });

  const itemsBySection = useMemo(() => {
    const grouped: Record<LeanCanvasSection, LeanCanvasItemDto[]> = {
      Problem: [],
      Solution: [],
      KeyMetrics: [],
      UniqueValueProposition: [],
      UnfairAdvantage: [],
      Channels: [],
      CustomerSegments: [],
      CostStructure: [],
      RevenueStreams: [],
    };
    if (!data) return grouped;
    for (const item of data.canvasItems) {
      grouped[item.section].push(item);
    }
    return grouped;
  }, [data]);

  return (
    <div className="h-screen overflow-y-auto bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Rocket className="h-4 w-4 text-primary" />
            <span>StartupSpace</span>
            <Badge variant="outline" className="text-[10px]">
              Investor &amp; Mentor Preview
            </Badge>
          </div>
          <Button variant="ghost" size="icon" onClick={toggleTheme} title="Змінити тему">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:px-6">
        {isLoading ? (
          <div className="space-y-6">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-xl" />
          </div>
        ) : isError || !data ? (
          <div className="mx-auto mt-16 max-w-md rounded-xl border bg-card p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-semibold">Посилання недійсне або закрите</h1>
            <p className="text-sm text-muted-foreground">
              Засновник стартапу вимкнув публічний доступ до цього проєкту або оновив токен посилання.
            </p>
          </div>
        ) : (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6 shadow-xs">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 rounded-2xl border">
                  {data.avatarPath && <AvatarImage src={data.avatarPath} alt={data.name} />}
                  <AvatarFallback className="rounded-2xl text-lg font-bold">
                    {data.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{data.name}</h1>
                    <Badge>{data.stage}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground md:text-base">
                    {data.tagline || "Інноваційний стартап-проєкт"}
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Lean Canvas</h2>
                <p className="text-xs text-muted-foreground">
                  Ключові блоки бізнес-моделі проєкту
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                <PublicCanvasCard
                  section="Problem"
                  className="md:row-span-2"
                  items={itemsBySection.Problem}
                />
                <PublicCanvasCard section="Solution" items={itemsBySection.Solution} />
                <PublicCanvasCard
                  section="UniqueValueProposition"
                  className="md:row-span-2"
                  items={itemsBySection.UniqueValueProposition}
                />
                <PublicCanvasCard
                  section="UnfairAdvantage"
                  items={itemsBySection.UnfairAdvantage}
                />
                <PublicCanvasCard
                  section="CustomerSegments"
                  className="md:row-span-2"
                  items={itemsBySection.CustomerSegments}
                />
                <PublicCanvasCard section="KeyMetrics" items={itemsBySection.KeyMetrics} />
                <PublicCanvasCard section="Channels" items={itemsBySection.Channels} />
                <div className="grid grid-cols-1 gap-3 md:col-span-5 md:grid-cols-2">
                  <PublicCanvasCard
                    section="CostStructure"
                    items={itemsBySection.CostStructure}
                  />
                  <PublicCanvasCard
                    section="RevenueStreams"
                    items={itemsBySection.RevenueStreams}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Roadmap &amp; Milestones</h2>
                <p className="text-xs text-muted-foreground">
                  Етапи реалізації та поточний прогрес виконання
                </p>
              </div>

              {data.milestones.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                    <Flag className="mb-2 h-7 w-7 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Етапи дорожньої карти ще не додані
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {data.milestones.map((m) => (
                    <Card key={m.id}>
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-base">{m.title}</CardTitle>
                              <Badge variant={MILESTONE_VARIANTS[m.status]}>{m.status}</Badge>
                            </div>
                            {m.description && <CardDescription>{m.description}</CardDescription>}
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatLocalDate(m.dueDateUtc)}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            Виконано {m.doneTasks} із {m.totalTasks} задач
                          </span>
                          <span className="font-semibold text-foreground">{m.progressPercent}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${m.progressPercent}%` }}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}