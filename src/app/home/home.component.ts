import { Component } from '@angular/core';
import { TimerComponent } from './timer/timer.component';
import { Co2TableComponent } from "./co2table/co2table.component";
import { O2TableComponent } from './o2table/o2table.component';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HeaderComponent } from './header/header.component';

const wholeNumber = (min: number) => [Validators.required, Validators.pattern(/^-?\d+$/), Validators.min(min), Validators.max(3600)];

const INVALID_FORM = 'Enter whole numbers in every box. Intervals and times must be from 1 to 3600.';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [TimerComponent, HeaderComponent, Co2TableComponent, O2TableComponent, ReactiveFormsModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  // CO2
  public carbonIntervals: number = 8;
  public carbonApneaInterval: number = 120;
  public carbonRestInterval: number = 180;
  public carbonDecrementAmount: number = 10;
  public carbonCurrentTable: Array<Interval> = [];

  public carbonFormError: string = '';

  public carbonTableForm = new FormGroup({
    intervals: new FormControl(8, wholeNumber(1)),
    apneaInterval: new FormControl(120, wholeNumber(1)),
    restInterval: new FormControl(180, wholeNumber(1)),
    decrementAmount: new FormControl(10, wholeNumber(0))
  });

  // Oxygen
  public oxygenIntervals: number = 8;
  public oxygenApneaInterval: number = 120;
  public oxygenRestInterval: number = 180;
  public oxygenIncrementAmount: number = 10;
  public oxygenCurrentTable: Array<Interval> = [];

  public oxygenFormError: string = '';

  public oxygenTableForm = new FormGroup({
    intervals: new FormControl(8, wholeNumber(1)),
    apneaInterval: new FormControl(120, wholeNumber(1)),
    restInterval: new FormControl(180, wholeNumber(1)),
    incrementAmount: new FormControl(10, wholeNumber(0))
  })

  constructor() {}

  ngOnInit() {
    this.carbonCurrentTable = this.generateCO2Table(this.carbonIntervals, this.carbonApneaInterval, this.carbonRestInterval, this.carbonDecrementAmount);
    this.oxygenCurrentTable = this.generateO2Table(this.oxygenIntervals, this.oxygenApneaInterval, this.oxygenRestInterval, this.oxygenIncrementAmount);
  }

  public generateCO2Table(intervals: number, apneaInterval: number, restInterval: number, decrementAmount: number): Array<Interval> {
    let table: Array<Interval> = [];

    for (let i = intervals; i > 0; i--) {
        let interval = {
            id: i,
            apnea: apneaInterval,
            rest: restInterval
        };
        table.push(interval);

        restInterval = restInterval - decrementAmount;
    }

    return table;
}

  public generateO2Table(intervals: number, apneaInterval: number, restInterval: number, incrementAmount: number): Array<Interval> {
    let table: Array<Interval> = [];

    for (let i = 0; i < intervals; i++) {
        let interval = {
            id: i,
            apnea: apneaInterval,
            rest: restInterval
        };
        table.push(interval);

        apneaInterval = apneaInterval + incrementAmount;
    }

    return table;
  }

  public submitCO2Form(event: any) {
    event.preventDefault();

    this.carbonFormError = '';
    if (!this.carbonTableForm.valid) {
      this.carbonFormError = INVALID_FORM;
      return;
    }

    const { intervals, restInterval, decrementAmount } = this.carbonTableForm.value;
    if (restInterval! - decrementAmount! * (intervals! - 1) < 1) {
      this.carbonFormError = 'The rest interval would run out before the last round. Use fewer intervals or a smaller decrement.';
      return;
    }

    this.carbonIntervals = this.carbonTableForm.value.intervals as number;
    this.carbonApneaInterval = this.carbonTableForm.value.apneaInterval as number;
    this.carbonRestInterval = this.carbonTableForm.value.restInterval as number;
    this.carbonDecrementAmount = this.carbonTableForm.value.decrementAmount as number;

    this.carbonCurrentTable = this.generateCO2Table(this.carbonIntervals, this.carbonApneaInterval, this.carbonRestInterval, this.carbonDecrementAmount);
  }

  public submitO2Form(event: any) {
    event.preventDefault();

    this.oxygenFormError = '';
    if (!this.oxygenTableForm.valid) {
      this.oxygenFormError = INVALID_FORM;
      return;
    }

    this.oxygenIntervals = this.oxygenTableForm.value.intervals as number;
    this.oxygenApneaInterval = this.oxygenTableForm.value.apneaInterval as number;
    this.oxygenRestInterval = this.oxygenTableForm.value.restInterval as number;
    this.oxygenIncrementAmount = this.oxygenTableForm.value.incrementAmount as number;

    this.oxygenCurrentTable = this.generateO2Table(this.oxygenIntervals, this.oxygenApneaInterval, this.oxygenRestInterval, this.oxygenIncrementAmount);
  }
}


export interface Interval {
  id: number
  apnea: number,
  rest: number
}