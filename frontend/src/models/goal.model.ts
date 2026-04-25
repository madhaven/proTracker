export interface Goal {
  id: string;
  title: string;
  description: string | null;
  createdOn: Date;
  completeBy: Date | null;
  completedOn: Date | null;
}
