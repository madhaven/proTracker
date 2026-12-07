import { TaskStatus } from "@models";

export interface TaskUpdateRequest {
    Title: string,
    Status: TaskStatus,
    GoalId: string | null,
    CompleteBy: Date | null,
};