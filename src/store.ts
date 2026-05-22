import * as vscode from 'vscode';
import { AppState, ExternalAuthProviderId, TeamGroup, TeamMember, TeamTask, UserRole } from './models';

const DEFAULT_STATE: AppState = {
  currentUserId: undefined,
  users: [],
  teams: [],
  tasks: []
};

export class TeamStore {
  private readonly stateKey = 'vectorTeamHub.state';

  constructor(private readonly context: vscode.ExtensionContext) {}

  getState(): AppState {
    const stored = this.context.globalState.get<AppState>(this.stateKey);
    if (!stored) {
      return { ...DEFAULT_STATE };
    }

    return {
      currentUserId: stored.currentUserId,
      users: stored.users ?? [],
      teams: stored.teams ?? [],
      tasks: stored.tasks ?? [],
      activeTeamId: stored.activeTeamId,
      activeMemberId: stored.activeMemberId
    };
  }

  async updateState(updater: (state: AppState) => AppState): Promise<AppState> {
    const nextState = updater(this.getState());
    await this.context.globalState.update(this.stateKey, nextState);
    return nextState;
  }

  getCurrentUser(state = this.getState()): TeamMember | undefined {
    return state.users.find(user => user.id === state.currentUserId);
  }

  async linkExternalIdentity(providerId: ExternalAuthProviderId, session: vscode.AuthenticationSession): Promise<AppState> {
    return this.updateState(state => {
      const linkedUserIndex = state.users.findIndex(user => {
        return (
          user.authProviderId === providerId &&
          user.authAccountId === session.account.id
        );
      });

      const label = session.account.label.trim();
      const matchedByEmailIndex = linkedUserIndex === -1
        ? state.users.findIndex(user => !user.authProviderId && user.email?.toLowerCase() === label.toLowerCase())
        : -1;

      if (linkedUserIndex !== -1) {
        const linkedUser = state.users[linkedUserIndex];
        const users = [...state.users];
        users[linkedUserIndex] = {
          ...linkedUser,
          authProviderId: providerId,
          authAccountId: session.account.id,
          authAccountLabel: label,
          email: linkedUser.email ?? label
        };

        return {
          ...state,
          users,
          currentUserId: linkedUser.id,
          activeMemberId: linkedUser.id
        };
      }

      if (matchedByEmailIndex !== -1) {
        const matchedUser = state.users[matchedByEmailIndex];
        const users = [...state.users];
        users[matchedByEmailIndex] = {
          ...matchedUser,
          authProviderId: providerId,
          authAccountId: session.account.id,
          authAccountLabel: label,
          email: matchedUser.email ?? label
        };

        return {
          ...state,
          users,
          currentUserId: matchedUser.id,
          activeMemberId: matchedUser.id
        };
      }

      const role: UserRole = state.users.some(user => user.role === 'admin') ? 'member' : 'admin';
      const user: TeamMember = {
        id: createId('member'),
        name: label,
        email: label,
        role,
        authProviderId: providerId,
        authAccountId: session.account.id,
        authAccountLabel: label
      };

      return {
        ...state,
        users: [...state.users, user],
        currentUserId: user.id,
        activeMemberId: user.id
      };
    });
  }

  async createUser(input: { name: string; email?: string; role: UserRole; authProviderId?: ExternalAuthProviderId; authAccountId?: string; authAccountLabel?: string }): Promise<AppState> {
    return this.updateState(state => {
      const user: TeamMember = {
        id: createId('user'),
        name: input.name,
        email: input.email,
        role: input.role,
        authProviderId: input.authProviderId,
        authAccountId: input.authAccountId,
        authAccountLabel: input.authAccountLabel
      };

      return {
        ...state,
        users: [...state.users, user],
        currentUserId: state.currentUserId ?? user.id,
        activeMemberId: user.id
      };
    });
  }

  async signOut(): Promise<AppState> {
    return this.updateState(state => ({ ...state, currentUserId: undefined }));
  }

  async createTeam(name: string, focus?: string): Promise<AppState> {
    return this.updateState(state => {
      const team: TeamGroup = {
        id: createId('team'),
        name,
        focus,
        memberIds: [],
        taskIds: []
      };

      return {
        ...state,
        teams: [...state.teams, team],
        activeTeamId: team.id
      };
    });
  }

  async addMember(input: { name: string; email?: string; teamId?: string; role?: UserRole }): Promise<AppState> {
    return this.updateState(state => {
      const member: TeamMember = {
        id: createId('member'),
        name: input.name,
        email: input.email,
        role: input.role ?? 'member',
        authAccountLabel: input.email
      };

      const teams = state.teams.map(team => {
        if (team.id !== input.teamId) {
          return team;
        }

        return {
          ...team,
          memberIds: [...team.memberIds, member.id]
        };
      });

      return {
        ...state,
        users: [...state.users, member],
        teams,
        activeMemberId: member.id,
        activeTeamId: input.teamId ?? state.activeTeamId
      };
    });
  }

  async assignTask(task: Omit<TeamTask, 'id' | 'createdAt'>): Promise<AppState> {
    return this.updateState(state => {
      const newTask: TeamTask = {
        ...task,
        id: createId('task'),
        createdAt: new Date().toISOString()
      };

      const teams = state.teams.map(team => {
        if (team.id !== newTask.teamId) {
          return team;
        }

        return {
          ...team,
          taskIds: [...team.taskIds, newTask.id]
        };
      });

      return {
        ...state,
        tasks: [newTask, ...state.tasks],
        teams,
        activeTeamId: newTask.teamId,
        activeMemberId: newTask.assigneeId
      };
    });
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}