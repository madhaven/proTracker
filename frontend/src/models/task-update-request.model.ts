import { TaskStatus } from "@models";

export interface TaskUpdateRequest {
    id: number;
    goalId: number | null;
    title: string;
    status: TaskStatus;
    completeBy: string | null;
    completedOn: string | null;
}