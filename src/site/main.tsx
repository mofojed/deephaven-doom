import { createRoot } from "react-dom/client";
import { RouterProvider, createHashRouter } from "react-router-dom";
import Home from "./Home";
import "./site.css";

// The site is one page. The route picks the benchmark page it shows, e.g. #/doom/ag-grid or
// #/text/matrix/deephaven, and the pages themselves are in bench.html.
const router = createHashRouter([{ path: "*", element: <Home /> }]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
