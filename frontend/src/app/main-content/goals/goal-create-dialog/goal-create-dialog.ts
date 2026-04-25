import { Component, ChangeDetectionStrategy, inject, output, ElementRef, ViewChild, AfterViewInit, ApplicationRef } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { GoalService, UtilService } from '@services';
import { ModalComponent, ButtonComponent, SvgComponent } from '@atoms';
import { ButtonType, SvgIcon } from '@constants';

@Component({
  selector: 'pt-goal-create-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, ButtonComponent, SvgComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './goal-create-dialog.html',
  styleUrl: './goal-create-dialog.css',
})
export class GoalDialog implements AfterViewInit {
  @ViewChild('titleInput') titleInput!: ElementRef<HTMLInputElement>;
  
  ButtonType = ButtonType;
  SvgIcon = SvgIcon;

  private readonly goalService = inject(GoalService);
  private readonly appRef = inject(ApplicationRef);
  private readonly utils = inject(UtilService);

  readonly handleClose = output<void>();

  readonly goalForm = new FormGroup({
    title: new FormControl('', Validators.required),
    description: new FormControl(''),
    targetDate: new FormControl(''),
  });

  ngAfterViewInit(): void {
    setTimeout(() => { this.titleInput?.nativeElement?.focus(); }, 50);
  }

  addGoal(): void {
    if (this.goalForm.invalid) return;
    const val = this.goalForm.value;
    
    this.utils.transition(this.appRef, () => {
      this.goalService.addGoal(
        val.title!,
        val.description ? val.description : undefined,
        val.targetDate ? new Date(val.targetDate) : undefined
      );
    });

    this.handleClose.emit();
  }

  onCancel(): void {
    this.handleClose.emit();
  }
}
