# Component structure

The component library follows atomic design by composition size:

- `atoms`: small controls that do one job and do not know about application data.
- `molecules`: small groups of atoms and text that communicate one piece of UI.
- `organisms`: substantial reusable sections that render application data.
- `pages`: route-level compositions that own screen behavior and data hooks.

Every component has its own folder. Component-specific styles live in that
folder's `styles.ts`; route files under `app` remain thin Expo Router entry
points.
