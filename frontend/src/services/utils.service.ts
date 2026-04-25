import { ApplicationRef, Injectable, inject, PLATFORM_ID } from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { Task } from "@models";

@Injectable({
  providedIn: 'root'
})
export class UtilService {
  private readonly platformId = inject(PLATFORM_ID);

  getTodayStart(): number {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  offsetFormattedDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const tzOffset = d.getTimezoneOffset();

    // Shift the time by the offset so that toISOString() outputs the local time values,
    // then drop the 'Z'
    const localISOTime = new Date(d.getTime() - tzOffset * 60000).toISOString().slice(0, -1);

    const absOffset = Math.abs(tzOffset);
    const hours = Math.floor(absOffset / 60).toString().padStart(2, '0');
    const minutes = (absOffset % 60).toString().padStart(2, '0');
    const sign = tzOffset > 0 ? '-' : '+';

    return `${localISOTime}${sign}${hours}:${minutes}`;
  }

  transition(appRef: ApplicationRef, uiOperation: () => void): void {
    if (isPlatformBrowser(this.platformId) && (document as any).startViewTransition) {
      (document as any).startViewTransition(() => {
        uiOperation();
        appRef.tick();
      });
    } else {
      uiOperation(); // for old browsers
    }
  }

  arrangeToPriority(tasks: Task[], lowPriorityFirst: boolean = false): Task[] {
    if (lowPriorityFirst) { return tasks.sort((a, b) => b.priority - a.priority); }
    else { return tasks.sort((a, b) => a.priority - b.priority) }
  }
}