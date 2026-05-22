export type UserRole = 'admin' | 'member';
export type ExternalAuthProviderId = 'microsoft' | 'google';

export interface TeamMember {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  authProviderId?: ExternalAuthProviderId;
  authAccountId?: string;
  authAccountLabel?: string;
  username?: string;
  passwordSalt?: string;
  passwordHash?: string;
}

export interface TeamTask {
  id: string;
  title: string;
  description: string;
  teamId: string;
  assigneeId: string;
  dueDate: string;
  status: 'todo' | 'doing' | 'done';
  priority: 'low' | 'medium' | 'high';
  notes?: string;
  createdAt: string;
}

export interface TeamGroup {
  id: string;
  name: string;
  focus?: string;
  memberIds: string[];
  taskIds: string[];
}

export interface AppState {
  currentUserId?: string;
  users: TeamMember[];
  teams: TeamGroup[];
  tasks: TeamTask[];
  activeTeamId?: string;
  activeMemberId?: string;
}