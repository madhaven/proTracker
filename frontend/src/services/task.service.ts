import { Injectable, computed, inject } from '@angular/core';
import { GoalStats, Task, TaskStatus, TaskToggleRequest, TaskUpdateRequest } from '@models';
import { HabitService, ApiService, UtilService } from '@services';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly api = inject(ApiService);
  private readonly habitService = inject(HabitService);
  private readonly utils = inject(UtilService);
  private readonly tasksResource = this.api.getResource<Task[]>('/task');

  readonly tasks = computed<Task[]>(() => {
    var rawTasks = this.tasksResource.value();
    if (!rawTasks) { return []; }
    return rawTasks.map((t: any) => ({
      ...t,
      id: String(t.id),
      goalId: t.goalId ? String(t.goalId) : null,
      habitId: t.habitId ? String(t.habitId) : null
    })) as Task[];
  });

  async addTask(title: string, goalId: string | null = null, date?: Date): Promise<void> {
    const request = {
      goalId: goalId || null,
      title: title,
      createdOn: this.utils.offsetFormattedDate(new Date()),
      completeBy: date,
      status: TaskStatus.Pending
    };

    await firstValueFrom(this.api.post<Task>('/task', request));
    this.tasksResource.reload();
  }

  async toggleTask(taskId: string): Promise<void> {
    const task = this.tasks().find(t => t.id === taskId)!;    
    const newStatus = task.taskStatus === TaskStatus.Completed
      ? TaskStatus.Pending
      : TaskStatus.Completed;
    
    const taskUpdateRequest: TaskToggleRequest = {
      TaskId: taskId, 
      Status: newStatus,
      Time: this.utils.offsetFormattedDate(new Date())
    };

    this.optimisticUpdate((ts: Task[]) => {
      return ts.map((t: Task) => {
        if (String(t.id) !== taskId) { return t; }
        return { ...t, taskStatus: newStatus };
      });
    });

    await firstValueFrom(this.api.put(`/task/toggle`, taskUpdateRequest));
    this.tasksResource.reload();
  }

  async updateTask(taskId: string, request: TaskUpdateRequest): Promise<void> {
    this.optimisticUpdate((ts: Task[]) => {
      return ts.map((t: Task) => {
        if (String(t.id) !== taskId) { return t; }
        return {
          ...t,
          title: request.title,
          taskStatus: request.status,
          goalId: request.goalId ? String(request.goalId) : null,
          completeBy: request.completeBy !== null && request.completeBy !== undefined ? new Date(request.completeBy) : null
        };
      });
    });

    await firstValueFrom(this.api.put(`/task/${taskId}`, request));
    this.tasksResource.reload();
  }

  async deleteTask(taskId: string): Promise<void> {
    this.optimisticUpdate((ts: Task[]) => {
      return ts.filter(t => String(t.id) !== taskId);
    });

    await firstValueFrom(this.api.delete(`/task/${taskId}`));
    this.tasksResource.reload();
  }

  getGoalStats(goalId: string): GoalStats { // TODO: improve
    const allTasks = this.tasks().filter(t => t.goalId === goalId);
    const total = allTasks.length;
    const completed = allTasks.filter(t => t.taskStatus === TaskStatus.Completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    return { total, completed, percentage, allTasks: allTasks };
  }

  async orphanGoalTasks(goalId: string): Promise<void> {
    const tasksToUpdate = this.tasks().filter(t => t.goalId === goalId);
    if (tasksToUpdate.length === 0) return;

    await Promise.all(
      tasksToUpdate.map(t => {
        const taskToUpdate = { ...t, goalId: null };
        return firstValueFrom(this.api.put(`/task/${t.id}`, this.toTaskDto(taskToUpdate)));
      })
    );
    this.tasksResource.reload();
  }

  async removeHabitTasks(habitId: string): Promise<void> {
    const tasksToDelete = this.tasks().filter(t => t.taskStatus !== TaskStatus.Completed
      // && t.habitId === habitId
    );
    if (tasksToDelete.length === 0) return;

    await Promise.all(
      tasksToDelete.map(t => firstValueFrom(this.api.delete(`/task/${t.id}`)))
    );
    this.tasksResource.reload();
  }

  async generateHabitTasks(): Promise<void> {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`;
    const currentTasks = this.tasks();

    const newTasksToCreate = this.habitService.habits()
      .filter(habit => habit.frequency === 'daily')
      .filter(habit => {
        const hasTaskToday = currentTasks.some(t =>
          String(t.createdOn).startsWith(todayStr)
          // && t.habitId === habit.id
        );
        return !hasTaskToday;
      })
      .map(habit => ({
        Title: habit.title,
        Status: TaskStatus.Pending,
        HabitId: habit.id,
        CreatedOn: this.utils.offsetFormattedDate(new Date())
      }));

    if (newTasksToCreate.length > 0) {
      await Promise.all(
        newTasksToCreate.map(request => firstValueFrom(this.api.post<Task>('/task', request)))
      );
      this.tasksResource.reload();
    }
  }

  // --- Private Helpers ---

  /**  Takes a function which will manipulate the tasks resource internally before the api returns */
  private optimisticUpdate(fun: (tasks: Task[]) => Task[]): void {
    const currentRawTasks = this.tasksResource.value();
    if (!currentRawTasks) { return; }
    const updatedRawTasks = fun(currentRawTasks);
    this.tasksResource.value.set(updatedRawTasks);
  }

  private toTaskDto(task: Task): Record<string, any> {
    return {
      Id: task.id,
      Title: task.title,
      Status: task.taskStatus,
      CreatedOn: task.createdOn,
      CompleteBy: task.completeBy,
      CompletedOn: task.completedOn,
      GoalId: task.goalId,
      // HabitId: task.habitId,
    };
  }
}
