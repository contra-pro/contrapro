// Run in the existing local browser tests after hydration. No page data is returned.
export function measureUI4() {
  const shell = document.querySelector('.ui4-live .shell');
  if (!shell) throw new Error('UI4_SHELL_MISSING');
  const width = innerWidth;
  const sidebar = shell.querySelector('.sidebar');
  const header = shell.querySelector('.masthead');
  const dashboard = shell.querySelector('.v41-dashboard');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const failures = [];
  if (document.documentElement.scrollWidth > width) failures.push('overflow');
  if (document.documentElement.dir !== (document.documentElement.lang === 'ar' ? 'rtl' : 'ltr')) failures.push('direction');
  if (width >= 1200 && shell.dataset.expanded === 'true' && sidebar.offsetWidth !== 224) failures.push('rail');
  if (width < 1024 && shell.dataset.mobile === 'false' && sidebar.offsetWidth) failures.push('mobile-rail');
  if (width < 1024 && shell.dataset.mobile === 'true' &&
      (!sidebar.offsetWidth || sidebar.querySelector('.agency-navigation a')?.offsetHeight > 64)) failures.push('drawer');
  if (width >= 1200 && header.offsetHeight !== 60) failures.push('header');
  if (width <= 760 && header.offsetHeight !== 56) failures.push('mobile-header');
  if (reduced && parseFloat(getComputedStyle(header).transitionDuration)) failures.push('motion');
  if (dashboard && (dashboard.querySelectorAll('.mp-stats > button').length !== 6 ||
      !dashboard.querySelector('.mp-panels .mp-chart') || !dashboard.querySelector('.mp-fleet'))) failures.push('dashboard');
  return {width,theme:shell.dataset.theme,failures};
}
