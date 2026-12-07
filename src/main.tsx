import { createRoot } from "react-dom/client";
import { Navigate, RouterProvider, createHashRouter } from "react-router-dom";
import FPSStats from "react-fps-stats";
import DeephavenApp from "./deephaven-grid/App.tsx";
import AgGridApp from "./ag-grid/App.tsx";
import GlideGridApp from "./glide-grid/App.tsx";
import RegularTableApp from "./regular-table/App.tsx";
import DirectCanvasApp from "./direct-canvas/App.tsx";
import CanvasImage from "./canvas-image/App.tsx";
import TextDemoPage from "./text-demos/TextDemoPage.tsx";
import BigTablePage from "./big-table/BigTablePage.tsx";
import PivotTablePage from "./pivot-table/PivotTablePage.tsx";

import "./index.css";

const router = createHashRouter([
  {
    path: "/",
    element: <DeephavenApp />,
  },
  {
    path: "/ag-grid",
    element: <AgGridApp />,
  },
  {
    path: "/glide-grid",
    element: <GlideGridApp />,
  },
  {
    path: "/regular-table",
    element: <RegularTableApp />,
  },
  {
    path: "/direct-canvas",
    element: <DirectCanvasApp />,
  },
  {
    path: "/canvas-image",
    element: <CanvasImage />,
  },
  {
    path: "/text",
    element: <Navigate to="/text/matrix/deephaven" replace />,
  },
  {
    path: "/text/:demoId/:gridId",
    element: <TextDemoPage />,
  },
  {
    path: "/scroll",
    element: <Navigate to="/scroll/deephaven" replace />,
  },
  {
    path: "/scroll/:gridId",
    element: <BigTablePage />,
  },
  {
    path: "/pivot",
    element: <Navigate to="/pivot/deephaven?n=1000" replace />,
  },
  {
    path: "/pivot/:gridId",
    element: <PivotTablePage />,
  },
]);

createRoot(document.getElementById("root")!).render(
  <>
    <FPSStats />
    <RouterProvider router={router} />
  </>
);
