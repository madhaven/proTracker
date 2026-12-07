import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { ModalComponent } from '@atoms';

@Component({
  selector: 'pt-task-edit-dialog',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './task-edit-dialog.html',
  styleUrl: './task-edit-dialog.css',
})
export class TaskEditDialog {
  readonly close = output<void>();

  onCancel(): void {
    this.close.emit();
  }
}