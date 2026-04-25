import { TaskStatus } from "@models";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  taskStatus: TaskStatus;
  priority: number;
  createdOn: Date;
  completeBy: Date | null;
  completedOn: Date | null;
  goalId: string | null;
  // habitId: string | null;
}
