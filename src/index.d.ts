declare module "react-fps-stats" {
  // It's CommonJS compiled from an ES module. In a "type": "module" package, Vite's default import of CommonJS is
  // module.exports, which has the component as its default.
  const fpsStats: { default: () => JSX.Element };
  export default fpsStats;
}
