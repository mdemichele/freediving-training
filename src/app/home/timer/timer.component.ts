import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { Interval } from '../home.component';

@Component({
  selector: 'app-timer',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './timer.component.html',
  styleUrl: './timer.component.scss'
})
export class TimerComponent implements OnChanges, OnDestroy {
  @Input() carbonCurrentTable: Array<Interval> = [];
  @Input() oxygenCurrentTable: Array<Interval> = [];
  public currentInterval: number = 0;
  public currentIntervalType: intervalType = intervalType.apnea;
  public selectedTable: Array<Interval> = [];
  public currentTime: number = 0;
  public timerMessage: string = 'Timer not started';
  public timerButton: string = 'Start Timer';
  public timerStarted: boolean = false;
  public timerType: string = 'carbon';

  public timerForm = new FormGroup({
    timerType: new FormControl('carbon')
  });

  private intervalId?: ReturnType<typeof setInterval>;
  private inSession: boolean = false;
  // When the current interval ends, in clock time. Counting ticks instead would run slow
  // whenever the browser delays them, as it does in a background tab.
  private endsAt: number = 0;

  ngOnChanges() {
    // A session already under way keeps its table. Reset picks up the new one.
    if (!this.inSession) {
      this.resetTimerValues();
    }
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }

  public handleTimer(): void {
    if (this.timerStarted) {
      this.stopTicking();
      this.timerMessage = 'Timer stopped';
    } else if (this.selectedTable.length > 0) {
      this.timerStarted = true;
      this.inSession = true;
      this.timerButton = 'Stop Timer';
      this.showCurrentInterval();
      this.endsAt = Date.now() + this.currentTime * 1000;
      this.intervalId = setInterval(() => this.tick(), 200);
    }
  }

  public resetTimerValues(): void {
    this.stopTicking();
    this.inSession = false;
    this.selectedTable = this.timerType === 'carbon' ? this.carbonCurrentTable : this.oxygenCurrentTable;
    this.currentInterval = 0;
    this.currentIntervalType = intervalType.apnea;
    this.currentTime = this.currentDuration();
    this.timerMessage = 'Timer not started';
  }

  public playEndTimerSound(): void {
    new Audio('assets/sounds/end-timer.wav').play().catch(error => console.warn('Could not play the timer sound', error));
  }

  public handleChooseTimerType(event: Event): void {
    event.preventDefault();
    this.timerType = this.timerForm.value.timerType as string;
    this.resetTimerValues();
  }

  private stopTicking(): void {
    clearInterval(this.intervalId);
    this.timerStarted = false;
    this.timerButton = 'Start Timer';
  }

  private currentDuration(): number {
    return this.selectedTable[this.currentInterval]?.[this.currentIntervalType] ?? 0;
  }

  private showCurrentInterval(): void {
    this.timerMessage = `Round ${this.currentInterval + 1} of ${this.selectedTable.length}: ${this.currentIntervalType}`;
  }

  private tick(): void {
    if (Date.now() >= this.endsAt) {
      this.playEndTimerSound();
    }
    // More than one interval can have ended if the browser was asleep.
    while (Date.now() >= this.endsAt) {
      if (!this.moveToNextInterval()) {
        this.resetTimerValues();
        this.timerMessage = 'Table complete';
        return;
      }
      this.endsAt += this.currentDuration() * 1000;
      this.showCurrentInterval();
    }
    this.currentTime = Math.ceil((this.endsAt - Date.now()) / 1000);
  }

  /** Apnea, then rest, then the next row. Returns false after the last rest. */
  private moveToNextInterval(): boolean {
    if (this.currentIntervalType === intervalType.apnea) {
      this.currentIntervalType = intervalType.rest;
      return true;
    }
    this.currentIntervalType = intervalType.apnea;
    this.currentInterval += 1;
    return this.currentInterval < this.selectedTable.length;
  }
}

export enum intervalType {
  apnea = 'apnea',
  rest = 'rest'
}
