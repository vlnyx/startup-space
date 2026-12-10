export type WorkspaceStage = "Idea" | "Validation" | "Mvp" | "Launch" | "Growth";
export type WorkspaceRole = "Founder" | "Member" | "Mentor";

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