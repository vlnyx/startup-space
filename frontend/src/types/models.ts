export type WorkspaceStage = "Idea" | "Validation" | "Mvp" | "Launch" | "Growth";
export type WorkspaceRole = "Founder" | "Member" | "Mentor";
export type MilestoneStatus = "Planned" | "Active" | "Completed";
export type WorkTaskStatus = "Backlog" | "Todo" | "InProgress" | "Review" | "Done";
export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export type LeanCanvasSection =
  | "Problem"
  | "Solution"
  | "KeyMetrics"
  | "UniqueValueProposition"
  | "UnfairAdvantage"
  | "Channels"
  | "CustomerSegments"
  | "CostStructure"
  | "RevenueStreams";

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  roleTitle: string;
  avatarPath: string | null;
  createdAtUtc: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserDto;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  tagline: string;
  stage: WorkspaceStage;
  inviteCode: string;
  publicShareToken: string;
  isPublicEnabled: boolean;
  avatarPath: string | null;
  ownerId: string;
  currentUserRole: WorkspaceRole;
  memberCount: number;
  createdAtUtc: string;
}

export interface WorkspaceMemberDto {
  userId: string;
  fullName: string;
  email: string;
  roleTitle: string;
  avatarPath: string | null;
  role: WorkspaceRole;
  joinedAtUtc: string;
}

export interface WorkspaceDetailsDto {
  id: string;
  name: string;
  tagline: string;
  stage: WorkspaceStage;
  inviteCode: string;
  publicShareToken: string;
  isPublicEnabled: boolean;
  avatarPath: string | null;
  ownerId: string;
  currentUserRole: WorkspaceRole;
  createdAtUtc: string;
  members: WorkspaceMemberDto[];
}

export interface MilestoneDto {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  dueDateUtc: string;
  status: MilestoneStatus;
  totalTasks: number;
  doneTasks: number;
  progressPercent: number;
}

export interface TaskDto {
  id: string;
  workspaceId: string;
  milestoneId: string | null;
  milestoneTitle: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeAvatarPath: string | null;
  title: string;
  descriptionMarkdown: string;
  status: WorkTaskStatus;
  priority: TaskPriority;
  position: number;
  dueDateUtc: string | null;
  tags: string[];
  commentsCount: number;
  createdAtUtc: string;
}

export interface TaskCommentDto {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorAvatarPath: string | null;
  createdAtUtc: string;
  content: string;
}

export interface ActivityLogDto {
  id: string;
  userId: string;
  userFullName: string;
  actionType: string;
  entityTitle: string;
  createdAtUtc: string;
}

export interface WorkspaceOverviewDto {
  stage: WorkspaceStage;
  nearestActiveMilestone: MilestoneDto | null;
  totalTasks: number;
  doneTasks: number;
  overallProgressPercent: number;
  myTasks: TaskDto[];
  recentActivities: ActivityLogDto[];
}

export interface LeanCanvasItemDto {
  id: string;
  workspaceId: string;
  section: LeanCanvasSection;
  content: string;
  order: number;
  updatedAtUtc: string;
}

export interface DocumentDto {
  id: string;
  workspaceId: string;
  title: string;
  contentMarkdown: string;
  authorId: string;
  authorName: string;
  updatedAtUtc: string;
}

export interface ShareSettingsDto {
  isPublicEnabled: boolean;
  publicShareToken: string;
  shareUrl: string;
}

export interface PublicMilestoneDto {
  id: string;
  title: string;
  description: string;
  dueDateUtc: string;
  status: MilestoneStatus;
  totalTasks: number;
  doneTasks: number;
  progressPercent: number;
}

export interface PublicWorkspaceDto {
  name: string;
  tagline: string;
  stage: WorkspaceStage;
  avatarPath: string | null;
  canvasItems: LeanCanvasItemDto[];
  milestones: PublicMilestoneDto[];
}

export interface OnlineUserDto {
  userId: string;
  fullName: string;
}