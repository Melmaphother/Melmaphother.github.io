// Shared optical settings for homepage and tools; dark glass stays subdued.
export const getGlassTheme = (dark) => ({
  frost: 0.08,
  dispersion: 0,
  specular: dark ? 0.4 : 0.85,
  edgeShade: 0.16,
  profile: 'squircle',
});

const navigationGlass = { dispersion: 0.05 };
const darkNavigationGlass = { ...navigationGlass, blur: 10 };

export const getNavigationGlass = (dark) => dark ? darkNavigationGlass : navigationGlass;
