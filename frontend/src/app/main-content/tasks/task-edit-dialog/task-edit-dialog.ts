import { Component, ChangeDetectionStrategy, inject, input, output, ElementRef, ViewChild, AfterViewInit, OnInit, ApplicationRef, signal } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { TaskService, GoalService, UtilService } from '@services';
import { ModalComponent } from '@atoms';
import { Task } from '@models';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'pt-task-edit-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-edit-dialog.html',
  styleUrl: './task-edit-dialog.css',
  providers: [DatePipe]
})
export class TaskEditDialog implements OnInit, AfterViewInit {
  @ViewChild('titleInput') titleInput!: ElementRef<HTMLInputElement>;

  private readonly taskService = inject(TaskService);
  private readonly goalService = inject(GoalService);
  private readonly appRef = inject(ApplicationRef);
  private readonly utils = inject(UtilService);
  private readonly datePipe = inject(DatePipe);

  readonly task = input.required<Task>();
  readonly goals = this.goalService.goals;
  readonly close = output<void>();
  readonly isLoading = signal(false);

  readonly taskForm = new FormGroup({
    title: new FormControl('', Validators.required),
    goalId: new FormControl(''),
    date: new FormControl(''),
  });

  private initialFormValues: any = null;

  ngOnInit(): void {
    const task = this.task();
    const formattedDate = task.completeBy ? this.datePipe.transform(task.completeBy, 'yyyy-MM-dd') : '';
    
    this.taskForm.patchValue({
      title: task.title,
      goalId: task.goalId || '',
      date: formattedDate || ''
    });

    this.initialFormValues = { ...this.taskForm.value };
  }

  hasChanges(): boolean {
    if (!this.initialFormValues) return false;
    const currentValues = this.taskForm.value;
    
    const normalize = (val: any) => val === null || val === undefined ? '' : String(val).trim();
    
    return normalize(currentValues.title) !== normalize(this.initialFormValues.title) ||
           normalize(currentValues.goalId) !== normalize(this.initialFormValues.goalId) ||
           normalize(currentValues.date) !== normalize(this.initialFormValues.date);
  }

  isSaveDisabled(): boolean {
    return this.taskForm.invalid || this.isLoading() || !this.hasChanges();
  }

  ngAfterViewInit(): void {
    setTimeout(() => { this.titleInput?.nativeElement?.focus(); }, 50);
  }

  async updateTask(): Promise<void> {
    if (this.isSaveDisabled()) return;
    const val = this.taskForm.value;

    this.isLoading.set(true);

    try {
      await this.taskService.updateTask(this.task().id, val.title!, val.goalId || null, val.date || null);
      
      this.utils.transition(this.appRef, () => {
        this.close.emit();
      });
    } catch (error) {
      console.error('Failed to update task:', error);
      this.isLoading.set(false);
    }
  }

  onCancel(): void {
    this.close.emit();
  }
}
