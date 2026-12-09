import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { RegularTableElement } from "regular-table";

// regular-table declares <regular-table> as the element itself, not the props React takes, so it can't be given a ref.
// This replaces it, which TypeScript only allows with skipLibCheck, as the two declarations conflict.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "regular-table": DetailedHTMLProps<HTMLAttributes<RegularTableElement>, RegularTableElement>;
    }
  }
}
