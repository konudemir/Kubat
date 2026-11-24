import { backAction, EXIT_WINDOW_MS } from '../back';

describe('android back on tabs', () => {
  it('leaves pushed screens to the stack', () => {
    expect(backAction('/profile', null, 0)).toBe('pass');
    expect(backAction('/diet/add', null, 0)).toBe('pass');
  });
  it('goes to Today from the other tabs', () => {
    expect(backAction('/workouts', null, 0)).toBe('go-today');
    expect(backAction('/diet', 5, 10)).toBe('go-today');
    expect(backAction('/progress', null, 0)).toBe('go-today');
  });
  it('on Today: warns first, exits on a second press within 2 s', () => {
    expect(backAction('/today', null, 1000)).toBe('warn');
    expect(backAction('/today', 1000, 1000 + EXIT_WINDOW_MS - 1)).toBe('exit');
    expect(backAction('/today', 1000, 1000 + EXIT_WINDOW_MS)).toBe('warn');
    expect(backAction('/today', 5000, 1000)).toBe('warn'); // clock went backwards
  });
});
