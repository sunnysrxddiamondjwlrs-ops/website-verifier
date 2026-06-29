/** Joins truthy class names — a tiny `clsx` substitute. */
export const cn = (...classes: Array<string | false | null | undefined>): string =>
  classes.filter(Boolean).join(' ');
