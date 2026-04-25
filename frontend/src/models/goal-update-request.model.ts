export interface GoalUpdateRequest {
  title: string;
  description: string | null;
  completeBy: string | null;
  completedOn: string | null;
}
