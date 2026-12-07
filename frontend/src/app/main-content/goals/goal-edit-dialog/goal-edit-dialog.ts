import { Component, ChangeDetectionStrategy, inject, input, output, ElementRef, ViewChild, AfterViewInit, OnInit, ApplicationRef, signal, computed } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { GoalService, UtilService } from '@services';
import { ModalComponent, SvgComponent, ButtonComponent } from '@atoms';
import { Goal } from '@models';
import { DatePipe } from '@angular/common';
import { SvgIcon, ButtonType } from '@constants';
import { GoalUpdateRequest } from '@models/goal-update-request.model';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'pt-goal-edit-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, SvgComponent, DatePipe, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './goal-edit-dialog.html',
  styleUrl: './goal-edit-dialog.css',
})
export class GoalEditDialog implements OnInit, AfterViewInit {
  @ViewChild('titleInput') titleInput!: ElementRef<HTMLInputElement>;
  
  ButtonType = ButtonType;
  SvgIcon = SvgIcon;

  private readonly goalService = inject(GoalService);
  private readonly appRef = inject(ApplicationRef);
  private readonly utils = inject(UtilService);
  private initialFormValues: any = null;

  readonly goal = input.required<Goal>();
  readonly closed = output();
  readonly isLoading = signal(false);
  
  readonly goalForm = new FormGroup({
    title: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl<string>(''),
    dateTarget: new FormControl<Date | null>(null),
  });

  private readonly formValues = toSignal(this.goalForm.valueChanges, { 
    initialValue: this.goalForm.getRawValue() 
  });

  readonly hasChanges = computed(() => {
    const currentValues = this.formValues();
    if (!this.initialFormValues || !currentValues) return false;
    
    const normalize = (val: any): string => {
      if (val instanceof Date) return val.toISOString().split('T')[0];
      return val === null || val === undefined ? '' : String(val).trim();
    };
    
    return normalize(currentValues.title) !== normalize(this.initialFormValues.title) ||
      normalize(currentValues.description) !== normalize(this.initialFormValues.description) ||
      normalize(currentValues.dateTarget) !== normalize(this.initialFormValues.dateTarget);
  });

  readonly isSaveDisabled = computed(() => {
    return this.goalForm.invalid || this.isLoading() || !this.hasChanges();
  });

  ngOnInit(): void {
    const goal = this.goal();
    this.goalForm.patchValue({
      title: goal.title,
      description: goal.description || null,
      dateTarget: goal.completeBy ? new Date(goal.completeBy) : null
    });

    this.initialFormValues = this.goalForm.getRawValue();
  }

  onDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.goalForm.patchValue({ dateTarget: input.valueAsDate });
    this.goalForm.get('dateTarget')?.markAsDirty();
  }

  ngAfterViewInit(): void {
    setTimeout(() => { this.titleInput?.nativeElement?.focus(); }, 50);
  }

  async updateGoal(): Promise<void> {
    if (this.isSaveDisabled()) return;
    
    const val = this.goalForm.getRawValue();
    const updateRequest: GoalUpdateRequest = {
      title: val.title,
      description: val.description || '',
      completeBy: val.dateTarget ? this.utils.offsetFormattedDate(val.dateTarget) : null,
      completedOn: null // TODO
    };

    this.isLoading.set(true);

    try {
      await this.goalService.updateGoal(this.goal().id, updateRequest);
      this.utils.transition(this.appRef, () => this.closed.emit());
    } catch (error) {
      console.error('Failed to update goal:', error);
      this.isLoading.set(false);
    }
  }

  onCancel(): void {
    this.closed.emit();
  }
}
