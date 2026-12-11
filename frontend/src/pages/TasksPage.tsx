import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  Flag,
  GripVertical,
  Kanban,
  List,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  formatLocalDate,
  formatLocalDateTime,
  toDateInputValue,
  toUtcIsoFromDateInput,
} from "@/lib/date";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type {
  MilestoneDto,
  TaskCommentDto,
  TaskDto,
  TaskPriority,
  WorkTaskStatus,
  WorkspaceDetailsDto,
} from "@/types/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const COLUMNS: { status: WorkTaskStatus; label: string }[] = [
  { status: "Backlog", label: "Backlog" },
  { status: "Todo", label: "To Do" },
  { status: "InProgress", label: "In Progress" },
  { status: "Review", label: "Review" },
  { status: "Done", label: "Done" },
];

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  Low: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  Medium: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  High: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  Urgent: "bg-red-500/15 text-red-600 dark:text-red-300",
};

interface SortableTaskCardProps {
  task: TaskDto;
  canEdit: boolean;
  onOpen: (task: TaskDto) => void;
}

function SortableTaskCard({ task, canEdit, onOpen }: SortableTaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !canEdit,
    data: { type: "Task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onOpen(task)}
      className={`group min-w-0 cursor-pointer rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-primary/40 ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium leading-snug break-words">{task.title}</span>
        {canEdit && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 cursor-grab text-muted-foreground opacity-60 hover:opacity-100 active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_COLORS[task.priority]}`}>
          {task.priority}
        </span>
        {task.milestoneTitle && (
          <Badge variant="outline" className="max-w-[130px] truncate text-[10px] px-1.5 py-0">
            <Flag className="mr-1 h-2.5 w-2.5 shrink-0" />
            {task.milestoneTitle}
          </Badge>
        )}
        {task.tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="max-w-full truncate text-[10px] px-1.5 py-0">
            {tag}
          </Badge>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="truncate">{task.assigneeName ?? "Не призначено"}</span>
        <div className="flex items-center gap-2 shrink-0">
          {task.commentsCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {task.commentsCount}
            </span>
          )}
          {task.dueDateUtc && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatLocalDate(task.dueDateUtc)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface KanbanColumnProps {
  status: WorkTaskStatus;
  label: string;
  tasks: TaskDto[];
  canEdit: boolean;
  onOpenTask: (task: TaskDto) => void;
}

function KanbanColumn({ status, label, tasks, canEdit, onOpenTask }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: "Column", status },
  });

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[380px] min-w-0 flex-col rounded-xl border bg-muted/30 p-2.5 transition-colors ${
        isOver ? "border-primary/60 bg-accent/30" : ""
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <Badge variant="secondary" className="text-xs">
          {tasks.length}
        </Badge>
      </div>

      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} canEdit={canEdit} onOpen={onOpenTask} />
          ))}
          {tasks.length === 0 && (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
              Перетягніть картку сюди
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function TasksPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();

  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterMilestone, setFilterMilestone] = useState("all");
  const [activeDragTask, setActiveDragTask] = useState<TaskDto | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newStatus, setNewStatus] = useState<WorkTaskStatus>("Todo");
  const [newPriority, setNewPriority] = useState<TaskPriority>("Medium");
  const [newMilestoneId, setNewMilestoneId] = useState("none");
  const [newAssigneeId, setNewAssigneeId] = useState("none");
  const [newDueDate, setNewDueDate] = useState("");
  const [newTags, setNewTags] = useState("");

  const [selectedTask, setSelectedTask] = useState<TaskDto | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatus, setEditStatus] = useState<WorkTaskStatus>("Todo");
  const [editPriority, setEditPriority] = useState<TaskPriority>("Medium");
  const [editMilestoneId, setEditMilestoneId] = useState("none");
  const [editAssigneeId, setEditAssigneeId] = useState("none");
  const [editDueDate, setEditDueDate] = useState("");
  const [editTags, setEditTags] = useState("");
  const [commentText, setCommentText] = useState("");

  const { data: workspace } = useQuery({
    queryKey: ["workspace", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<WorkspaceDetailsDto>(`/workspaces/${workspaceId}`);
      return data;
    },
  });

  const { data: milestones = [] } = useQuery({
    queryKey: ["milestones", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<MilestoneDto[]>(`/workspaces/${workspaceId}/milestones`);
      return data;
    },
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", workspaceId],
    enabled: Boolean(workspaceId),
    queryFn: async () => {
      const { data } = await api.get<TaskDto[]>(`/workspaces/${workspaceId}/tasks`);
      return data;
    },
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["task-comments", workspaceId, selectedTask?.id],
    enabled: Boolean(workspaceId && selectedTask?.id),
    queryFn: async () => {
      const { data } = await api.get<TaskCommentDto[]>(
        `/workspaces/${workspaceId}/tasks/${selectedTask!.id}/comments`
      );
      return data;
    },
  });

  const canEdit =
    isOnline &&
    (workspace?.currentUserRole === "Founder" || workspace?.currentUserRole === "Member");

  const openTaskDetails = (task: TaskDto) => {
    setSelectedTask(task);
    setEditTitle(task.title);
    setEditDesc(task.descriptionMarkdown);
    setEditStatus(task.status);
    setEditPriority(task.priority);
    setEditMilestoneId(task.milestoneId ?? "none");
    setEditAssigneeId(task.assigneeId ?? "none");
    setEditDueDate(toDateInputValue(task.dueDateUtc));
    setEditTags(task.tags.join(", "));
    setCommentText("");
  };

  useEffect(() => {
    if (searchParams.get("create") === "1" && canEdit) {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }

    const targetTaskId = searchParams.get("taskId");
    if (targetTaskId && tasks.length > 0) {
      const found = tasks.find((t) => t.id === targetTaskId);
      if (found) {
        openTaskDetails(found);
        const next = new URLSearchParams(searchParams);
        next.delete("taskId");
        setSearchParams(next, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, canEdit, tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filterAssignee !== "all" && t.assigneeId !== filterAssignee) return false;
      if (filterPriority !== "all" && t.priority !== filterPriority) return false;
      if (filterMilestone !== "all" && t.milestoneId !== filterMilestone) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const inTitle = t.title.toLowerCase().includes(q);
        const inDesc = t.descriptionMarkdown.toLowerCase().includes(q);
        const inTags = t.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inTags) return false;
      }
      return true;
    });
  }, [tasks, filterAssignee, filterPriority, filterMilestone, search]);

  const tasksByColumn = useMemo(() => {
    const map: Record<WorkTaskStatus, TaskDto[]> = {
      Backlog: [],
      Todo: [],
      InProgress: [],
      Review: [],
      Done: [],
    };
    for (const task of filteredTasks) {
      map[task.status].push(task);
    }
    for (const col of COLUMNS) {
      map[col.status].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [filteredTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const moveMutation = useMutation({
    mutationFn: async (payload: { taskId: string; status: WorkTaskStatus; position: number }) => {
      const { data } = await api.patch<TaskDto>(`/workspaces/${workspaceId}/tasks/${payload.taskId}/move`, {
        status: payload.status,
        position: payload.position,
      });
      return data;
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", workspaceId] });
      const previousTasks = queryClient.getQueryData<TaskDto[]>(["tasks", workspaceId]);

      queryClient.setQueryData<TaskDto[]>(["tasks", workspaceId], (old = []) =>
        old
          .map((t) =>
            t.id === payload.taskId
              ? { ...t, status: payload.status, position: payload.position }
              : t
          )
          .sort((a, b) => a.position - b.position)
      );

      return { previousTasks };
    },
    onError: (_err, _payload, context) => {
      if (context?.previousTasks) {
        queryClient.setQueryData(["tasks", workspaceId], context.previousTasks);
      }
      toast.error("Не вдалося перемістити задачу");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const tags = newTags
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await api.post(`/workspaces/${workspaceId}/tasks`, {
        title: newTitle,
        descriptionMarkdown: newDesc,
        status: newStatus,
        priority: newPriority,
        milestoneId: newMilestoneId === "none" ? null : newMilestoneId,
        assigneeId: newAssigneeId === "none" ? null : newAssigneeId,
        dueDateUtc: toUtcIsoFromDateInput(newDueDate),
        tags,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      setNewStatus("Todo");
      setNewPriority("Medium");
      setNewMilestoneId("none");
      setNewAssigneeId("none");
      setNewDueDate("");
      setNewTags("");
      toast.success("Задачу створено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося створити задачу");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { taskId: string; body: Record<string, unknown> }) => {
      const { data } = await api.patch<TaskDto>(
        `/workspaces/${workspaceId}/tasks/${payload.taskId}`,
        payload.body
      );
      return data;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      if (selectedTask?.id === updated.id) {
        toast.success("Задачу оновлено");
        setSelectedTask(updated);
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося оновити задачу");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      await api.delete(`/workspaces/${workspaceId}/tasks/${taskId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
      setSelectedTask(null);
      toast.success("Задачу видалено");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося видалити задачу");
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/workspaces/${workspaceId}/tasks/${selectedTask!.id}/comments`, {
        content: commentText,
      });
    },
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["task-comments", workspaceId, selectedTask?.id] });
      queryClient.invalidateQueries({ queryKey: ["tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail ?? "Не вдалося додати коментар");
    },
  });

  const handleSaveTaskDetails = () => {
    if (!selectedTask) return;
    const tags = editTags
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateMutation.mutate({
      taskId: selectedTask.id,
      body: {
        title: editTitle,
        descriptionMarkdown: editDesc,
        status: editStatus,
        priority: editPriority,
        milestoneId: editMilestoneId === "none" ? null : editMilestoneId,
        clearMilestone: editMilestoneId === "none",
        assigneeId: editAssigneeId === "none" ? null : editAssigneeId,
        clearAssignee: editAssigneeId === "none",
        dueDateUtc: toUtcIsoFromDateInput(editDueDate),
        clearDueDate: !editDueDate,
        tags,
      },
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as TaskDto | undefined;
    if (task) {
      setActiveDragTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragTask(null);
    if (!canEdit) return;

    const { active, over } = event;
    if (!over) return;

    const activeTask = active.data.current?.task as TaskDto | undefined;
    if (!activeTask) return;

    const overType = over.data.current?.type as "Column" | "Task" | undefined;
    let targetStatus: WorkTaskStatus = activeTask.status;

    if (overType === "Column") {
      targetStatus = over.data.current?.status as WorkTaskStatus;
    } else if (overType === "Task") {
      const overTask = over.data.current?.task as TaskDto;
      targetStatus = overTask.status;
    }

    const columnTasks = tasks
      .filter((t) => t.status === targetStatus && t.id !== activeTask.id)
      .sort((a, b) => a.position - b.position);

    let newPosition = 1000;
    if (columnTasks.length === 0) {
      newPosition = 1000;
    } else if (overType === "Column") {
      newPosition = columnTasks[columnTasks.length - 1].position + 1000;
    } else {
      const overIndex = columnTasks.findIndex((t) => t.id === over.id);
      if (overIndex <= 0) {
        newPosition = columnTasks[0].position / 2;
      } else {
        const prev = columnTasks[overIndex - 1];
        const next = columnTasks[overIndex];
        newPosition = (prev.position + next.position) / 2;
      }
    }

    if (activeTask.status === targetStatus && Math.abs(activeTask.position - newPosition) < 0.0001) {
      return;
    }

    moveMutation.mutate({
      taskId: activeTask.id,
      status: targetStatus,
      position: newPosition,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">Керування задачами команди у форматі Kanban та списку</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border bg-muted p-0.5">
            <Button
              variant={viewMode === "board" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => setViewMode("board")}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={() => setViewMode("list")}
            >
              <List className="h-3.5 w-3.5" />
              List
            </Button>
          </div>

          {canEdit && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Нова задача
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Пошук за назвою або тегом..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8"
          />
        </div>

        <Select value={filterAssignee} onValueChange={(v) => setFilterAssignee(v ?? "all")}>
          <SelectTrigger className="h-9 w-[170px]">
            <SelectValue>
              {filterAssignee === "all"
                ? "Усі виконавці"
                : workspace?.members.find((m) => m.userId === filterAssignee)?.fullName ?? "Виконавець"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Усі виконавці</SelectItem>
            {workspace?.members.map((m) => (
              <SelectItem key={m.userId} value={m.userId}>
                {m.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterPriority} onValueChange={(v) => setFilterPriority(v ?? "all")}>
          <SelectTrigger className="h-9 w-[150px]">
            <SelectValue>
              {filterPriority === "all" ? "Усі пріоритети" : filterPriority}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Усі пріоритети</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterMilestone} onValueChange={(v) => setFilterMilestone(v ?? "all")}>
          <SelectTrigger className="h-9 w-[180px]">
            <SelectValue>
              {filterMilestone === "all"
                ? "Усі етапи"
                : milestones.find((m) => m.id === filterMilestone)?.title ?? "Milestone"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Усі етапи</SelectItem>
            {milestones.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          {COLUMNS.map((c) => (
            <Skeleton key={c.status} className="h-[380px] w-full rounded-xl" />
          ))}
        </div>
      ) : viewMode === "board" ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.status}
                status={col.status}
                label={col.label}
                tasks={tasksByColumn[col.status]}
                canEdit={canEdit}
                onOpenTask={openTaskDetails}
              />
            ))}
          </div>
          <DragOverlay>
            {activeDragTask ? (
              <div className="w-[240px] rounded-lg border bg-card p-3 shadow-lg">
                <p className="text-sm font-medium">{activeDragTask.title}</p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Задача</th>
                <th className="px-4 py-3 font-medium">Статус</th>
                <th className="px-4 py-3 font-medium">Пріоритет</th>
                <th className="px-4 py-3 font-medium">Виконавець</th>
                <th className="px-4 py-3 font-medium">Milestone</th>
                <th className="px-4 py-3 font-medium">Дедлайн</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    Задач за обраними фільтрами не знайдено
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-muted/30">
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => openTaskDetails(task)}
                        className="text-left font-medium hover:underline"
                      >
                        {task.title}
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <Select
                        disabled={!canEdit}
                        value={task.status}
                        onValueChange={(v) => {
                          if (!v) return;
                          updateMutation.mutate({
                            taskId: task.id,
                            body: { status: v as WorkTaskStatus },
                          });
                        }}
                      >
                        <SelectTrigger className="h-8 w-[135px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {COLUMNS.map((c) => (
                            <SelectItem key={c.status} value={c.status}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-2.5">
                      <Select
                        disabled={!canEdit}
                        value={task.priority}
                        onValueChange={(v) => {
                          if (!v) return;
                          updateMutation.mutate({
                            taskId: task.id,
                            body: { priority: v as TaskPriority },
                          });
                        }}
                      >
                        <SelectTrigger className="h-8 w-[120px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {task.assigneeName ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {task.milestoneTitle ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {formatLocalDate(task.dueDateUtc)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Нова задача</DialogTitle>
            <DialogDescription>Заповніть деталі задачі для команди</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Назва</Label>
              <Input
                placeholder="Наприклад, Зверстати лендінг MVP"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Опис (Markdown)</Label>
              <Textarea
                rows={3}
                placeholder="Критерії виконання, посилання на макети..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 min-w-0">
                <Label>Статус</Label>
                <Select value={newStatus} onValueChange={(v) => setNewStatus(v as WorkTaskStatus)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLUMNS.map((c) => (
                      <SelectItem key={c.status} value={c.status}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 min-w-0">
                <Label>Пріоритет</Label>
                <Select value={newPriority} onValueChange={(v) => setNewPriority(v as TaskPriority)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1 min-w-0">
                <Label>Milestone</Label>
                <Select value={newMilestoneId} onValueChange={(v) => setNewMilestoneId(v ?? "none")}>
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {newMilestoneId === "none"
                        ? "Без етапу"
                        : milestones.find((m) => m.id === newMilestoneId)?.title ?? "Оберіть етап"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Без етапу</SelectItem>
                    {milestones.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 min-w-0">
                <Label>Виконавець</Label>
                <Select value={newAssigneeId} onValueChange={(v) => setNewAssigneeId(v ?? "none")}>
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {newAssigneeId === "none"
                        ? "Не призначено"
                        : workspace?.members.find((m) => m.userId === newAssigneeId)?.fullName ?? "Оберіть виконавця"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не призначено</SelectItem>
                    {workspace?.members.map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Дедлайн</Label>
                <Input type="date" value={newDueDate} onChange={(e) => setNewDueDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Теги (через кому)</Label>
                <Input
                  placeholder="Frontend, MVP, Bug"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Скасувати
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={!canEdit || !newTitle.trim() || createMutation.isPending}
            >
              Створити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedTask)} onOpenChange={(open) => !open && setSelectedTask(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Деталі задачі</DialogTitle>
            <DialogDescription>Редагування параметрів та обговорення в команді</DialogDescription>
          </DialogHeader>

          {selectedTask && (
            <div className="space-y-4 py-1">
              <div className="space-y-1">
                <Label>Назва</Label>
                <Input
                  disabled={!canEdit}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Опис (Markdown)</Label>
                <Textarea
                  disabled={!canEdit}
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 min-w-0">
                  <Label>Статус</Label>
                  <Select
                    disabled={!canEdit}
                    value={editStatus}
                    onValueChange={(v) => setEditStatus(v as WorkTaskStatus)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COLUMNS.map((c) => (
                        <SelectItem key={c.status} value={c.status}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 min-w-0">
                  <Label>Пріоритет</Label>
                  <Select
                    disabled={!canEdit}
                    value={editPriority}
                    onValueChange={(v) => setEditPriority(v as TaskPriority)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 min-w-0">
                  <Label>Milestone</Label>
                  <Select
                    disabled={!canEdit}
                    value={editMilestoneId}
                    onValueChange={(v) => setEditMilestoneId(v ?? "none")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {editMilestoneId === "none"
                          ? "Без етапу"
                          : milestones.find((m) => m.id === editMilestoneId)?.title ?? "Оберіть етап"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Без етапу</SelectItem>
                      {milestones.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 min-w-0">
                  <Label>Виконавець</Label>
                  <Select
                    disabled={!canEdit}
                    value={editAssigneeId}
                    onValueChange={(v) => setEditAssigneeId(v ?? "none")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {editAssigneeId === "none"
                          ? "Не призначено"
                          : workspace?.members.find((m) => m.userId === editAssigneeId)?.fullName ?? "Оберіть виконавця"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Не призначено</SelectItem>
                      {workspace?.members.map((m) => (
                        <SelectItem key={m.userId} value={m.userId}>
                          {m.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Дедлайн</Label>
                  <Input
                    disabled={!canEdit}
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Теги</Label>
                  <Input
                    disabled={!canEdit}
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                  />
                </div>
              </div>

              {canEdit && (
                <div className="flex items-center justify-between pt-1">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteMutation.mutate(selectedTask.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    Видалити
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveTaskDetails}
                    disabled={!editTitle.trim() || updateMutation.isPending}
                  >
                    Зберегти зміни
                  </Button>
                </div>
              )}

              <Separator />

              <div className="space-y-3">
                <h4 className="text-sm font-semibold">Коментарі ({comments.length})</h4>
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Поки немає коментарів</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="rounded-lg border bg-muted/30 p-2.5 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="font-medium text-foreground">{c.authorName}</span>
                          <span>{formatLocalDateTime(c.createdAtUtc)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-foreground">{c.content}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <Input
                    disabled={!isOnline}
                    placeholder={isOnline ? "Написати коментар..." : "Коментування недоступне офлайн"}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && isOnline && commentText.trim()) {
                        addCommentMutation.mutate();
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    onClick={() => addCommentMutation.mutate()}
                    disabled={!isOnline || !commentText.trim() || addCommentMutation.isPending}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}