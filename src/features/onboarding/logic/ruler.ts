/** true when v is a whole multiple of m (float-safe). Used to put ruler majors on round values. */
export const isMultiple = (v: number, m: number) => m > 0 && Math.abs(v / m - Math.round(v / m)) < 1e-6;
