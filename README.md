# React + D3.js Data Visualization Dashboard

A responsive dashboard with five interactive, reusable D3 charts — line, bar, donut, tidy tree and scatter plot — built with React, strict TypeScript, Tailwind CSS and D3 v7.

## Screenshots

Captured from the production build (`npm run build && npm run preview`).

| Desktop (1400px) | Tablet (820px) | Mobile (390px) |
| --- | --- | --- |
| ![Desktop dashboard](docs/screenshots/01-dashboard-desktop.png) | ![Tablet dashboard](docs/screenshots/02-dashboard-tablet.png) | ![Mobile dashboard](docs/screenshots/03-dashboard-mobile.png) |

**Interactions**

| Line chart: hover tooltip and active point | Bar chart: keyboard focus highlight |
| --- | --- |
| ![Line chart tooltip](docs/screenshots/04-line-tooltip.png) | ![Bar chart focus](docs/screenshots/05-bar-focus-tooltip.png) |
| **Donut chart: segment tooltip with value and %** | **Scatter plot: tooltip with ID, spend, revenue, channel** |
| ![Donut tooltip](docs/screenshots/06-donut-tooltip.png) | ![Scatter tooltip](docs/screenshots/07-scatter-tooltip.png) |

**Tidy tree with Product and Operations collapsed**

![Tree collapsed](docs/screenshots/08-tree-collapsed.png)

**Accessible data table alternative**

![Data table](docs/screenshots/09-accessible-data-table.png)

## Prerequisites

- Node.js **18 or newer** (tested on 18.19)
- npm 9+ (or pnpm)

> Vite 5 is used because it is the newest Vite release that supports Node 18. On Node 20.19+ the project also works unchanged.

## Installation

```bash
npm install
```

## Local development

```bash
npm run dev
```

Open the URL Vite prints (default http://localhost:5173).

## Production build

```bash
npm run build     # type-checks (tsc -b) then bundles to dist/
npm run preview   # serves the production build locally
```

`npm run typecheck` runs the TypeScript check alone.

## Project structure

```
src/
  charts/       LineChart, BarChart, DonutChart, TidyTree, ScatterPlot (one self-contained component each)
  components/   ChartCard, ChartTooltip, Legend, DataTable (React-rendered, Tailwind-styled UI)
  data/         The five supplied JSON datasets, a typed loader (index.ts) and accessible table models
  hooks/        useElementSize (ResizeObserver), usePrefersReducedMotion
  types/        Data record types and shared chart types
  utils/        D3 helpers (margin convention, idempotent element creation, axis styling), formatters, palette
```

## Design and implementation decisions

**DOM ownership.** React renders the page, cards, legends, tooltips and each chart's `<svg>` element. D3 owns everything *inside* each SVG, inside a `useEffect` that reads the element through a ref. React never renders children into a chart SVG, so the two never fight over the same nodes.

**Stable, duplicate-free updates.** All marks use keyed data joins (`date`, `category`, `id`, tree path). Structural groups such as axes and gridlines are created through `ensure()`, which joins a single-item array, so redraws after resizing update elements in place instead of appending duplicates.

**Responsiveness.** Each chart measures its container with a `ResizeObserver`, throttled to one update per animation frame and ignored when the size has not changed. Charts follow the D3 margin convention. Tick counts scale with the available space, and the bar chart rotates category labels and enlarges its bottom margin when the bars get narrow.

**Rendering efficiency.** Datasets are parsed once at module load, so props stay the same objects between renders. Charts are wrapped in `React.memo`, and draw effects depend only on data, size and labels. Showing a tooltip re-renders the chart component but does not redraw the SVG.

**Cleanup.** Every draw effect returns a cleanup that unbinds all D3 event listeners and interrupts running transitions. The ResizeObserver, animation frames and media-query listeners are released on unmount.

**Interactivity.**
- Line: hovering anywhere snaps to the nearest month (bisector). The active point is enlarged and filled, and a dashed guide line marks it.
- Bar: bars grow in with a staggered D3 transition, once, on first load only. The hovered or focused bar darkens while the others dim.
- Donut: the hovered segment grows. The tooltip shows category, raw value and percentage.
- Tree: click a department, or press Enter/Space while it has focus, to collapse or expand it. Collapse state lives in a ref, so it survives resizes. Nodes animate out of their parent.
- Scatter: the hovered point is enlarged and outlined, and the others fade.

**Accessibility.**
- Every chart SVG is labelled by its card's title and description.
- Every data mark can be reached with Tab and has a descriptive `aria-label`. Focusing a mark shows the same tooltip as hovering it.
- Tree branches are buttons with `aria-expanded`.
- Every card has a collapsible "View data table" with the exact values.
- Meaning never depends on colour alone. The scatter plot uses a different shape per channel, collapsed tree nodes show "(+N)", and the legends include labels and percentages.
- The palette uses Tailwind 700 shades, which meet 4.5:1 contrast against white text.
- `prefers-reduced-motion` turns animations off.

**Styling.** All styling uses Tailwind classes, including classes applied to D3-created SVG elements (`fill-*`, `stroke-*`, `text-*`). Inline values are used only where they are data-driven: categorical fill colours and tooltip coordinates.

**Assumptions.** Revenue and ad spend are in USD thousands, shown as `$42k`. The donut's values total 100, and percentages are computed from the actual sum.
