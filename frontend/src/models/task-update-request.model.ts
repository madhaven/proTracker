import { TaskStatus } from "@models";

export interface TaskUpdateRequest {
  id: string;
  goalId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  completeBy: string | null;
  completedOn: string | null;
}