import { Injectable, computed, inject } from '@angular/core';
import { Goal } from '@models';
import { GoalUpdateRequest } from '@models/goal-update-request.model';
import { ApiService, UtilService } from '@services';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GoalService {
  private readonly api = inject(ApiService);
  private readonly utils = inject(UtilService);
  private readonly goalsResource = this.api.getResource<Goal[]>('/goal');

  readonly goals = computed(() => {
    const rawGoals = this.goalsResource.value() ?? [];
    return rawGoals.map((g: any) => ({ ...g, id: String(g.id) })) as Goal[];
  });

  async addGoal(title: string, description?: string, targetDate?: Date) {
    const newGoal = {
      title: title,
      description: description || null,
      dateAdded: this.utils.offsetFormattedDate(new Date()),
      dateTarget: targetDate ? this.utils.offsetFormattedDate(targetDate) : null,
    };
    await firstValueFrom(this.api.post<Goal>('/goal', newGoal));
    this.goalsResource.reload();
  }

  async deleteGoal(goalId: string) {
    await firstValueFrom(this.api.delete(`/goal/${goalId}`));
    this.goalsResource.reload();
  }

  async updateGoal(
    goalId: string,
    updatedGoal: GoalUpdateRequest
  ) {
    await firstValueFrom(this.api.put<Goal>(`/goal/${goalId}`, updatedGoal));
    this.goalsResource.reload();
  }

  getGoalById(goalId: string): Goal | undefined {
    return this.goals().find(g => g.id === goalId);
  }
}
