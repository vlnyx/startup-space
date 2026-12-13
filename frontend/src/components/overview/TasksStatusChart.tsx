import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TaskDto, WorkTaskStatus } from "@/types/models";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_CONFIG: { status: WorkTaskStatus; label: string; color: string }[] = [
  { status: "Backlog", label: "Backlog", color: "#64748b" },
  { status: "Todo", label: "To Do", color: "#3b82f6" },
  { status: "InProgress", label: "In Progress", color: "#f59e0b" },
  { status: "Review", label: "Review", color: "#8b5cf6" },
  { status: "Done", label: "Done", color: "#10b981" },
];

export function TasksStatusChart({ tasks }: { tasks: TaskDto[] }) {
  const data = useMemo(
    () =>
      STATUS_CONFIG.map((cfg) => ({
        name: cfg.label,
        count: tasks.filter((t) => t.status === cfg.status).length,
        color: cfg.color,
      })),
    [tasks]
  );

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Розподіл задач за статусами</CardTitle>
        <CardDescription className="text-xs">
          Актуальний зріз навантаження по колонках Kanban ({tasks.length} задач)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--card)",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" name="Задач" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}