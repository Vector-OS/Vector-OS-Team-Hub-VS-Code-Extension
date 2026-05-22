"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamStore = void 0;
const DEFAULT_STATE = {
    currentUserId: undefined,
    users: [],
    teams: [],
    tasks: []
};
class TeamStore {
    context;
    stateKey = 'vectorTeamHub.state';
    constructor(context) {
        this.context = context;
    }
    getState() {
        const stored = this.context.globalState.get(this.stateKey);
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
    async updateState(updater) {
        const nextState = updater(this.getState());
        await this.context.globalState.update(this.stateKey, nextState);
        return nextState;
    }
    getCurrentUser(state = this.getState()) {
        return state.users.find(user => user.id === state.currentUserId);
    }
    async linkExternalIdentity(providerId, session) {
        return this.updateState(state => {
            const linkedUserIndex = state.users.findIndex(user => {
                return (user.authProviderId === providerId &&
                    user.authAccountId === session.account.id);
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
            const role = state.users.some(user => user.role === 'admin') ? 'member' : 'admin';
            const user = {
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
    async createUser(input) {
        return this.updateState(state => {
            const user = {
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
    async signOut() {
        return this.updateState(state => ({ ...state, currentUserId: undefined }));
    }
    async createTeam(name, focus) {
        return this.updateState(state => {
            const team = {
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
    async addMember(input) {
        return this.updateState(state => {
            const member = {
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
    async assignTask(task) {
        return this.updateState(state => {
            const newTask = {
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
exports.TeamStore = TeamStore;
function createId(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
//# sourceMappingURL=store.js.map