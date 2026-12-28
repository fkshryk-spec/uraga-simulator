// International yard and international nautical mile. Keep rounding at the UI boundary.
export const METRES_PER_NM = 1852;
export const METRES_PER_YARD = 0.9144;
export const KNOT = METRES_PER_NM / 3600; // metres per second
export const nauticalMiles = metres => metres / METRES_PER_NM;
export const yards = metres => metres / METRES_PER_YARD;
