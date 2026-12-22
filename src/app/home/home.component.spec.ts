import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeComponent } from './home.component';
import { TimerComponent } from './timer/timer.component';

/** Drives the real page: forms, tables and timer together, with a fake clock. */
describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let page: HTMLElement;
  let sound: jasmine.Spy;

  beforeEach(async () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(2026, 0, 1));
    sound = spyOn(TimerComponent.prototype, 'playEndTimerSound');
    await TestBed.configureTestingModule({ imports: [HomeComponent] }).compileComponents();
    fixture = TestBed.createComponent(HomeComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    jasmine.clock().uninstall();
  });

  const text = (selector: string) => page.querySelector(selector)!.textContent!.trim();
  const rows = (table: string) =>
    Array.from(page.querySelectorAll(`${table} .table-row`)).map(row => (row.textContent!.match(/\d+/g) ?? []).map(Number));

  function wait(seconds: number) {
    for (let i = 0; i < seconds; i++) jasmine.clock().tick(1000);
    fixture.detectChanges();
  }

  function press(label: string) {
    const button = Array.from(page.querySelectorAll('button')).find(b => b.textContent!.trim() === label);
    if (!button) throw new Error(`no "${label}" button`);
    button.click();
    fixture.detectChanges();
  }

  function fill(form: number, values: Record<string, string>) {
    const el = page.querySelectorAll('.table-form')[form];
    for (const [name, value] of Object.entries(values)) {
      const input = el.querySelector<HTMLInputElement>(`[formControlName=${name}]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
    el.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  function choose(type: string) {
    const select = page.querySelector<HTMLSelectElement>('app-timer select')!;
    select.value = type;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    press('Use table');
  }

  it('warns against practicing in water alone', () => {
    expect(text('.safety-note')).toContain('Never practice breath-holds in water alone.');
  });

  it('labels every box', () => {
    for (const input of Array.from(page.querySelectorAll('input'))) {
      expect(input.labels!.length).withContext(input.id).toBe(1);
    }
  });

  it('shows the default tables', () => {
    expect(rows('app-co2table')).toEqual([180, 170, 160, 150, 140, 130, 120, 110].map(rest => [120, rest]));
    expect(rows('app-o2table')).toEqual([120, 130, 140, 150, 160, 170, 180, 190].map(apnea => [apnea, 180]));
  });

  it('O2 form lengthens the breath-hold and leaves the rest alone', () => {
    fill(1, { intervals: '3', apneaInterval: '60', restInterval: '90', incrementAmount: '15' });
    expect(rows('app-o2table')).toEqual([[60, 90], [75, 90], [90, 90]]);
  });

  it('refuses a CO2 table whose rest would run out', () => {
    const before = rows('app-co2table');
    fill(0, { intervals: '8', restInterval: '60', decrementAmount: '10' });
    expect(rows('app-co2table')).toEqual(before);
    expect(text('[role=alert]')).toContain('rest');
  });

  it('refuses empty, zero and fractional values', () => {
    const before = rows('app-co2table');
    for (const intervals of ['', '0', '-2', '2.5']) {
      fill(0, { intervals });
      expect(rows('app-co2table')).withContext(`intervals "${intervals}"`).toEqual(before);
    }
  });

  it('starts on the CO2 table without choosing one first', () => {
    expect(text('.timer-display')).toBe('120s');
    press('Start Timer');
    wait(120);
    expect(text('.timer-display')).toBe('180s');
    expect(text('.timer-message')).toContain('rest');
  });

  it('runs every interval, then finishes', () => {
    fill(0, { intervals: '2', apneaInterval: '5', restInterval: '4', decrementAmount: '1' });
    choose('carbon');
    press('Start Timer');
    const seen: string[] = [];
    for (let i = 0; i < 17; i++) {
      seen.push(text('.timer-display') + text('.timer-message').match(/apnea|rest/)![0][0]);
      wait(1);
    }
    expect(seen.join(' ')).toBe('5sa 4sa 3sa 2sa 1sa 4sr 3sr 2sr 1sr 5sa 4sa 3sa 2sa 1sa 3sr 2sr 1sr');
    expect(text('.timer-message')).toContain('complete');
    expect(sound).toHaveBeenCalledTimes(4);
    wait(10);
    expect(sound).toHaveBeenCalledTimes(4);
    press('Start Timer');
    expect(text('.timer-display')).toBe('5s');
  });

  it('pauses and resumes from the same second', () => {
    press('Start Timer');
    wait(20);
    press('Stop Timer');
    wait(30);
    expect(text('.timer-display')).toBe('100s');
    press('Start Timer');
    wait(1);
    expect(text('.timer-display')).toBe('99s');
  });

  it('reset goes back to the first breath-hold', () => {
    press('Start Timer');
    wait(130);
    press('Reset Timer');
    wait(5);
    expect(text('.timer-display')).toBe('120s');
    press('Start Timer');
    expect(text('.timer-message')).toContain('apnea');
    wait(120);
    expect(text('.timer-display')).toBe('180s');
  });

  it('choosing a table mid-session stops and starts over on that table', () => {
    fill(1, { intervals: '2', apneaInterval: '50' });
    press('Start Timer');
    wait(130);
    choose('oxygen');
    wait(5);
    expect(text('.timer-display')).toBe('50s');
    press('Start Timer');
    expect(text('.timer-message')).toContain('apnea');
  });

  it('uses a regenerated table without choosing it again', () => {
    fill(0, { apneaInterval: '45' });
    expect(text('.timer-display')).toBe('45s');
  });

  it('keeps real time when the browser delays ticks, as it does in a background tab', () => {
    press('Start Timer');
    const now = Date.now();
    jasmine.clock().mockDate(new Date(now + 60_000)); // a minute passes with no ticks
    wait(1);
    expect(text('.timer-display')).toBe('59s');
  });

  it('stops counting when the page is left', () => {
    press('Start Timer');
    fixture.destroy();
    jasmine.clock().tick(200_000);
    expect(sound).not.toHaveBeenCalled();
  });
});
