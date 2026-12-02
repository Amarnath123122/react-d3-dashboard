import { hierarchy, tree, type HierarchyNode, type HierarchyPointLink, type HierarchyPointNode } from 'd3-hierarchy';
import { select } from 'd3-selection';
import { linkHorizontal } from 'd3-shape';
import { memo, useEffect, useRef } from 'react';
import { useElementSize } from '../hooks/useElementSize';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { Margin } from '../types/chart';
import type { TreeDatum } from '../types/data';
import { ensure, innerSize, INTERACTION_EVENTS } from '../utils/d3';

export interface TidyTreeProps {
  data: TreeDatum;
  labelledBy: string;
  describedBy: string;
}

type PointNode = HierarchyPointNode<TreeDatum>;
type PointLink = HierarchyPointLink<TreeDatum>;
interface Point {
  x: number;
  y: number;
}

/** Left room for the root label, right room for leaf labels. */
const MARGIN: Margin = { top: 28, right: 96, bottom: 16, left: 48 };
const TOGGLE_DURATION_MS = 350;
const NODE_RADIUS = 6;

/** Path of names from the root: stable and unique even if names repeat in different branches. */
const nodeId = (node: HierarchyNode<TreeDatum>): string =>
  node
    .ancestors()
    .reverse()
    .map((n) => n.data.name)
    .join('/');

const childCount = (node: HierarchyNode<TreeDatum>): number => node.data.children?.length ?? 0;

function TidyTreeComponent({ data, labelledBy, describedBy }: TidyTreeProps) {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  /** Collapsed node ids survive resizes and re-renders without triggering React renders. */
  const collapsed = useRef<Set<string>>(new Set());
  /** Last drawn position of each node, so new nodes can grow out of their parent. */
  const positions = useRef<Map<string, Point>>(new Map());

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || size.width === 0 || size.height === 0) return;

    const inner = innerSize(size, MARGIN);
    const layout = tree<TreeDatum>().size([inner.height, inner.width]);
    const link = linkHorizontal<{ source: Point; target: Point }, Point>()
      .x((d) => d.y)
      .y((d) => d.x);

    const svg = select(svgElement);
    const plot = ensure(svg, 'g', 'plot').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);
    const linkLayer = ensure(plot, 'g', 'links');
    const nodeLayer = ensure(plot, 'g', 'nodes');

    const render = (animate: boolean) => {
      const root = hierarchy(data);
      // Hide the children of collapsed nodes; the source data is never mutated.
      root.each((node) => {
        if (collapsed.current.has(nodeId(node))) node.children = undefined;
      });
      const laidOut = layout(root);
      const nodes = laidOut.descendants();
      const links = laidOut.links();
      const duration = animate && !reducedMotion ? TOGGLE_DURATION_MS : 0;

      // Where a node that is appearing should start: its parent's previous position.
      const origin = (node: PointNode): Point => {
        const parent = node.parent;
        const previous = parent ? positions.current.get(nodeId(parent)) : undefined;
        return previous ?? { x: node.x, y: node.y };
      };

      linkLayer
        .selectAll<SVGPathElement, PointLink>('path')
        .data(links, (d) => nodeId(d.target))
        .join(
          (enter) =>
            enter
              .append('path')
              .attr('class', 'fill-none stroke-slate-300')
              .attr('stroke-width', 1.5)
              .attr('d', (d) => {
                const start = origin(d.target);
                return link({ source: start, target: start });
              }),
          (update) => update,
          (exit) => exit.transition().duration(duration).attr('opacity', 0).remove(),
        )
        .transition()
        .duration(duration)
        .attr('opacity', 1)
        .attr('d', link);

      const nodeGroups = nodeLayer
        .selectAll<SVGGElement, PointNode>('g.node')
        .data(nodes, nodeId)
        .join(
          (enter) => {
            const group = enter
              .append('g')
              .attr('class', 'node outline-none')
              .attr('opacity', 0)
              .attr('transform', (d) => {
                const start = origin(d);
                return `translate(${start.y},${start.x})`;
              });
            group.append('circle').attr('r', NODE_RADIUS).attr('stroke-width', 2);
            group.append('text').attr('dominant-baseline', 'central');
            return group;
          },
          (update) => update,
          (exit) => exit.transition().duration(duration).attr('opacity', 0).remove(),
        );

      nodeGroups
        .transition()
        .duration(duration)
        .attr('opacity', 1)
        .attr('transform', (d) => `translate(${d.y},${d.x})`);

      const isBranch = (d: PointNode) => childCount(d) > 0;
      const isCollapsed = (d: PointNode) => collapsed.current.has(nodeId(d));

      nodeGroups
        .classed('cursor-pointer', isBranch)
        .attr('tabindex', (d) => (isBranch(d) ? 0 : null))
        .attr('role', (d) => (isBranch(d) ? 'button' : null))
        .attr('aria-expanded', (d) => (isBranch(d) ? String(!isCollapsed(d)) : null))
        .attr('aria-label', (d) =>
          isBranch(d)
            ? `${d.data.name}, ${childCount(d)} children, ${isCollapsed(d) ? 'collapsed' : 'expanded'}`
            : null,
        );

      nodeGroups.select('circle').attr('class', (d) => {
        if (!isBranch(d)) return 'fill-slate-400 stroke-slate-400';
        return isCollapsed(d) ? 'fill-sky-600 stroke-sky-600' : 'fill-white stroke-sky-600';
      });

      // Branch labels sit above their node; leaf labels sit to the right.
      // Collapsed branches show "(+N)" so state does not rely on colour alone.
      nodeGroups
        .select('text')
        .attr('class', (d) =>
          isBranch(d)
            ? 'fill-slate-900 text-sm font-semibold stroke-white [paint-order:stroke] [stroke-width:4px]'
            : 'fill-slate-700 text-sm',
        )
        .attr('x', (d) => (isBranch(d) ? 0 : NODE_RADIUS + 6))
        .attr('y', (d) => (isBranch(d) ? -NODE_RADIUS - 10 : 0))
        .attr('text-anchor', (d) => (isBranch(d) ? 'middle' : 'start'))
        .text((d) => (isCollapsed(d) ? `${d.data.name} (+${childCount(d)})` : d.data.name));

      const toggle = (d: PointNode) => {
        const id = nodeId(d);
        if (collapsed.current.has(id)) collapsed.current.delete(id);
        else collapsed.current.add(id);
        render(true);
      };

      nodeGroups
        .on('click', (_event: MouseEvent, d) => {
          if (isBranch(d)) toggle(d);
        })
        .on('keydown', (event: KeyboardEvent, d) => {
          if (isBranch(d) && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            toggle(d);
          }
        });

      positions.current = new Map(nodes.map((n) => [nodeId(n), { x: n.x, y: n.y }]));
    };

    render(false);

    return () => {
      nodeLayer.selectAll('g.node').on(INTERACTION_EVENTS, null);
      svg.selectAll('*').interrupt();
    };
  }, [data, size, reducedMotion]);

  return (
    <div ref={containerRef} className="relative h-96 w-full">
      <svg
        ref={svgRef}
        width={size.width}
        height={size.height}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        role="group"
        className="block overflow-visible"
      />
    </div>
  );
}

export const TidyTree = memo(TidyTreeComponent);
