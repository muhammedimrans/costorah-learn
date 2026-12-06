import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type {
  DiagramEdge,
  DiagramNode,
  HudMetric,
  NodeTone,
  PacketKind,
} from '../types/aineb';

interface IsometricStageProps {
  metrics: HudMetric[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend: Array<{ kind: PacketKind; label: string }>;
  paused: boolean;
  replayKey: number;
  onReplay: () => void;
  onTogglePause: () => void;
  isDark: boolean;
  stepKey: string;
}

const TONE_PALETTE_LIGHT: Record<
  NodeTone,
  { top: string; sideL: string; sideR: string; halo: string; text: string }
> = {
  neutral: {
    top: '#f4eee4',
    sideL: '#e5ddd0',
    sideR: '#d7cec0',
    halo: 'rgba(143, 132, 120, 0.16)',
    text: '#1d1b18',
  },
  amber: {
    top: '#f8dfaa',
    sideL: '#ecc982',
    sideR: '#ddb564',
    halo: 'rgba(227, 174, 60, 0.24)',
    text: '#1d1b18',
  },
  sky: {
    top: '#cfe2f6',
    sideL: '#b1ceec',
    sideR: '#96bae0',
    halo: 'rgba(47, 134, 206, 0.22)',
    text: '#1d1b18',
  },
  violet: {
    top: '#e2d7f3',
    sideL: '#ccbce7',
    sideR: '#b8a3da',
    halo: 'rgba(124, 99, 208, 0.22)',
    text: '#1d1b18',
  },
  green: {
    top: '#d4e7be',
    sideL: '#bad59d',
    sideR: '#a0c37f',
    halo: 'rgba(95, 174, 87, 0.25)',
    text: '#1d1b18',
  },
  rose: {
    top: '#f6d2ca',
    sideL: '#e9b7ac',
    sideR: '#dc9d8f',
    halo: 'rgba(208, 104, 58, 0.24)',
    text: '#1d1b18',
  },
};

const TONE_PALETTE_DARK: Record<
  NodeTone,
  { top: string; sideL: string; sideR: string; halo: string; text: string }
> = {
  neutral: {
    top: '#38332c',
    sideL: '#2e2923',
    sideR: '#24201b',
    halo: 'rgba(239, 230, 214, 0.08)',
    text: '#efe6d6',
  },
  amber: {
    top: '#5f4d2e',
    sideL: '#4d3e24',
    sideR: '#3e311c',
    halo: 'rgba(227, 174, 60, 0.18)',
    text: '#f5ead6',
  },
  sky: {
    top: '#334861',
    sideL: '#28394e',
    sideR: '#1f2d3e',
    halo: 'rgba(91, 163, 224, 0.2)',
    text: '#eaf2fb',
  },
  violet: {
    top: '#4c3b66',
    sideL: '#3d2e53',
    sideR: '#302443',
    halo: 'rgba(157, 134, 228, 0.2)',
    text: '#f2ecfb',
  },
  green: {
    top: '#3e512e',
    sideL: '#314123',
    sideR: '#26331b',
    halo: 'rgba(127, 194, 120, 0.22)',
    text: '#ecf6e6',
  },
  rose: {
    top: '#633b33',
    sideL: '#502e28',
    sideR: '#40241f',
    halo: 'rgba(227, 130, 87, 0.22)',
    text: '#fbece8',
  },
};

const PACKET_COLORS: Record<PacketKind, { fill: string; stroke: string }> = {
  request: { fill: '#e8834d', stroke: '#1d1b18' },
  control: { fill: '#7fc278', stroke: '#1d1b18' },
  alert: { fill: '#e3ae3c', stroke: '#1d1b18' },
};

function computeEdgePath(from: DiagramNode, to: DiagramNode, curveOffset = 0): {
  d: string;
  midX: number;
  midY: number;
} {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  // Trim start/end so connectors touch the outer contour of each node cleanly
  const startPad = 48;
  const endPad = 52;
  const sx = from.x + ux * startPad;
  const sy = from.y + uy * startPad;
  const ex = to.x - ux * endPad;
  const ey = to.y - uy * endPad;

  const mx = (sx + ex) / 2 - uy * curveOffset;
  const my = (sy + ey) / 2 + ux * curveOffset;

  if (Math.abs(curveOffset) < 2) {
    return {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      midX: mx,
      midY: my,
    };
  }
  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    midX: mx,
    midY: my,
  };
}

function NodeGlyph({ kind, stroke }: { kind: DiagramNode['kind']; stroke: string }) {
  switch (kind) {
    case 'agent':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-9" y="-6" width="18" height="12" rx="3" />
          <circle cx="-3.5" cy="0" r="1.4" fill={stroke} />
          <circle cx="3.5" cy="0" r="1.4" fill={stroke} />
          <line x1="0" y1="-6" x2="0" y2="-10" />
        </g>
      );
    case 'gateway':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-10" y="-6" width="20" height="5.5" rx="1.5" />
          <rect x="-10" y="2" width="20" height="5.5" rx="1.5" />
          <circle cx="-6" cy="-3.2" r="1" fill={stroke} />
          <circle cx="-6" cy="4.8" r="1" fill={stroke} />
        </g>
      );
    case 'identity':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="-4" cy="0" r="4.5" />
          <line x1="0.5" y1="0" x2="10" y2="0" />
          <line x1="6.5" y1="0" x2="6.5" y2="3.5" />
          <line x1="9.5" y1="0" x2="9.5" y2="3.5" />
        </g>
      );
    case 'nonce':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="8" />
          <polyline points="0,-4.5 0,0.5 3.5,2.5" />
        </g>
      );
    case 'ebpf':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-6.5" y="-6.5" width="13" height="13" rx="2" />
          <line x1="-10" y1="-3" x2="-6.5" y2="-3" />
          <line x1="-10" y1="3" x2="-6.5" y2="3" />
          <line x1="6.5" y1="-3" x2="10" y2="-3" />
          <line x1="6.5" y1="3" x2="10" y2="3" />
          <line x1="-3" y1="-10" x2="-3" y2="-6.5" />
          <line x1="3" y1="-10" x2="3" y2="-6.5" />
        </g>
      );
    case 'taint':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M -10 -5 L 10 -5 L 3 2 L 3 8 L -3 6 L -3 2 Z" />
        </g>
      );
    case 'guardrail':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0 -8 L 9 -4 V 2 C 9 6 5 9 0 11 C -5 9 -9 6 -9 2 V -4 Z" />
          <polyline points="-3.5,1 -1,3.5 4,-1.5" />
        </g>
      );
    case 'honeypot':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="0,-8 8,-3.5 8,3.5 0,8 -8,3.5 -8,-3.5" />
          <circle cx="0" cy="0" r="2.2" fill={stroke} />
        </g>
      );
    case 'upstream':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="8" />
          <ellipse cx="0" cy="0" rx="3.8" ry="8" />
          <line x1="-8" y1="0" x2="8" y2="0" />
        </g>
      );
    case 'dashboard':
      return (
        <g stroke={stroke} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-10" y="-7" width="20" height="14" rx="2" />
          <line x1="-5" y1="3" x2="-5" y2="-1" />
          <line x1="0" y1="3" x2="0" y2="-4" />
          <line x1="5" y1="3" x2="5" y2="0" />
        </g>
      );
    default:
      return null;
  }
}

function IsometricNodeShape({
  node,
  isDark,
}: {
  node: DiagramNode;
  isDark: boolean;
}) {
  const palette = isDark ? TONE_PALETTE_DARK[node.tone] : TONE_PALETTE_LIGHT[node.tone];
  const ink = isDark ? '#efe6d6' : '#1d1b18';
  const pillBg = isDark ? '#24201c' : '#fbf7f1';
  const opacity = node.dimmed ? 0.55 : 1;

  if (node.kind === 'laptop') {
    return (
      <g transform={`translate(${node.x}, ${node.y})`} opacity={opacity}>
        {/* Grounded isometric halo */}
        {node.highlight && (
          <ellipse cx="0" cy="24" rx="68" ry="30" fill={palette.halo} />
        )}
        {/* Base platform slab */}
        <path
          d="M -52 6 L 0 -22 L 52 6 L 0 34 Z"
          fill={palette.top}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M -52 6 L 0 34 L 0 44 L -52 16 Z"
          fill={palette.sideL}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M 52 6 L 0 34 L 0 44 L 52 16 Z"
          fill={palette.sideR}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Laptop keyboard base */}
        <path
          d="M -27 3 L 2 -12 L 30 3 L 1 18 Z"
          fill={isDark ? '#4a4339' : '#ebe4d8'}
          stroke={ink}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Laptop screen angled up */}
        <path
          d="M -27 3 L -27 -30 L 3 -45 L 3 -12 Z"
          fill={isDark ? '#2b2620' : '#35312c'}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M -23 -2 L -23 -26 L -1 -37 L -1 -13 Z"
          fill={isDark ? '#3f3830' : '#f9f5ee'}
          stroke={ink}
          strokeWidth="1"
        />
        {/* Tiny mini chart bars on screen */}
        <line x1="-18" y1="-21" x2="-6" y2="-27" stroke="#7c63d0" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="-18" y1="-15" x2="-9" y2="-19" stroke="#5fae57" strokeWidth="2" strokeLinecap="round" />
        {/* Floating bottom label pill */}
        <g transform="translate(0, 62)">
          <rect
            x="-46"
            y="-12"
            width="92"
            height="24"
            rx="12"
            fill={pillBg}
            stroke={ink}
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill={ink}
          >
            {node.label}
          </text>
        </g>
        {node.tag && (
          <g transform="translate(0, -60)">
            <rect
              x={-Math.max(54, node.tag.length * 3.7)}
              y="-12"
              width={Math.max(108, node.tag.length * 7.4)}
              height="24"
              rx="12"
              fill={pillBg}
              stroke={ink}
              strokeWidth="1.4"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="var(--font-mono)"
              fill={ink}
            >
              {node.tag}
            </text>
          </g>
        )}
      </g>
    );
  }

  if (node.kind === 'ledger' || node.kind === 'vault') {
    return (
      <g transform={`translate(${node.x}, ${node.y})`} opacity={opacity}>
        {node.highlight && (
          <ellipse cx="0" cy="24" rx="54" ry="24" fill={palette.halo} />
        )}
        {/* Isometric Cylinder body */}
        <path
          d="M -32 -16 L -32 18 A 32 15 0 0 0 32 18 L 32 -16 Z"
          fill={palette.sideL}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Horizontal ledger band */}
        <path
          d="M -32 2 A 32 15 0 0 0 32 2"
          fill="none"
          stroke={ink}
          strokeWidth="1.2"
          opacity="0.45"
        />
        {/* Cylinder top face */}
        <ellipse
          cx="0"
          cy="-16"
          rx="32"
          ry="15"
          fill={palette.top}
          stroke={ink}
          strokeWidth="1.7"
        />
        {/* Small center lock/stack icon */}
        <rect x="-7" y="-21" width="14" height="9" rx="2" fill="none" stroke={ink} strokeWidth="1.4" />
        <line x1="-4" y1="-16.5" x2="4" y2="-16.5" stroke={ink} strokeWidth="1.4" />
        {/* Label badge below cylinder */}
        <g transform="translate(0, 52)">
          <rect
            x="-58"
            y="-13"
            width="116"
            height="26"
            rx="12"
            fill={pillBg}
            stroke={ink}
            strokeWidth="1.35"
          />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill={ink}
          >
            {node.label}
          </text>
        </g>
        {node.tag && (
          <g transform="translate(0, -46)">
            <rect
              x={-Math.max(46, node.tag.length * 3.5)}
              y="-11"
              width={Math.max(92, node.tag.length * 7)}
              height="22"
              rx="11"
              fill={pillBg}
              stroke={ink}
              strokeWidth="1.3"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fontFamily="var(--font-mono)"
              fill={ink}
            >
              {node.tag}
            </text>
          </g>
        )}
      </g>
    );
  }

  // Standard extruded rounded isometric hexagonal prism (chunky keycap block like reference)
  const words = node.label.split(' ');
  const labelLines: string[] =
    node.label.length > 11 && words.length >= 2
      ? [
          words.slice(0, Math.ceil(words.length / 2)).join(' '),
          words.slice(Math.ceil(words.length / 2)).join(' '),
        ]
      : [node.label];

  return (
    <g transform={`translate(${node.x}, ${node.y})`} opacity={opacity}>
      {node.highlight && (
        <ellipse cx="0" cy="28" rx="74" ry="34" fill={palette.halo} />
      )}
      {/* Left extruded bevel */}
      <path
        d="M -56 -10 L -56 12 L 0 42 L 0 20 Z"
        fill={palette.sideL}
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Right extruded bevel */}
      <path
        d="M 56 -10 L 56 12 L 0 42 L 0 20 Z"
        fill={palette.sideR}
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Wide rounded-feeling isometric top surface */}
      <path
        d="M -10 -34 L 10 -34 L 56 -10 L 56 -2 L 10 22 L -10 22 L -56 -2 L -56 -10 Z"
        fill={palette.top}
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Node icon at upper center */}
      <g transform="translate(0, -18) scale(0.78)">
        <NodeGlyph kind={node.kind} stroke={palette.text} />
      </g>
      {/* Crisp centered 1- or 2-line node label safely inside top face */}
      {labelLines.length === 1 ? (
        <text
          x="0"
          y="6"
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="var(--font-mono)"
          fill={palette.text}
        >
          {labelLines[0]}
        </text>
      ) : (
        <>
          <text
            x="0"
            y="1"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill={palette.text}
          >
            {labelLines[0]}
          </text>
          <text
            x="0"
            y="13"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill={palette.text}
          >
            {labelLines[1]}
          </text>
        </>
      )}
      {node.sublabel && (
        <text
          x="0"
          y="58"
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fontFamily="var(--font-mono)"
          fill={isDark ? '#b4aa9f' : '#5f584f'}
        >
          {node.sublabel}
        </text>
      )}
      {/* Optional live load/budget meter pill above block */}
      {node.meter && (
        <g transform="translate(0, -52)">
          <rect
            x="-48"
            y="-12"
            width="96"
            height="22"
            rx="11"
            fill={pillBg}
            stroke={ink}
            strokeWidth="1.35"
          />
          <rect
            x="-40"
            y="-4"
            width="42"
            height="6"
            rx="3"
            fill={isDark ? '#3c352d' : '#e5ddd0'}
          />
          <rect
            x="-40"
            y="-4"
            width={Math.max(4, (42 * Math.min(100, node.meter.percent)) / 100)}
            height="6"
            rx="3"
            fill={
              node.meter.status === 'critical'
                ? '#d0683a'
                : node.meter.status === 'warning'
                  ? '#e3ae3c'
                  : '#5fae57'
            }
          />
          <text
            x="24"
            y="2.5"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill={ink}
          >
            {node.meter.percent}%
          </text>
        </g>
      )}
      {!node.meter && node.tag && (
        <g transform="translate(0, -52)">
          <rect
            x={-Math.max(48, node.tag.length * 3.55)}
            y="-11"
            width={Math.max(96, node.tag.length * 7.1)}
            height="22"
            rx="11"
            fill={pillBg}
            stroke={ink}
            strokeWidth="1.3"
          />
          <text
            x="0"
            y="3.5"
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill={ink}
          >
            {node.tag}
          </text>
        </g>
      )}
    </g>
  );
}

export const IsometricStage: React.FC<IsometricStageProps> = ({
  metrics,
  nodes,
  edges,
  legend,
  paused,
  replayKey,
  onReplay,
  onTogglePause,
  isDark,
  stepKey,
}) => {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const ink = isDark ? '#efe6d6' : '#1d1b18';
  const mutedEdge = isDark ? '#7d7261' : '#9a9286';
  const labelBg = isDark ? '#24201c' : '#fbf7f1';

  return (
    <div
      data-testid="isometric-stage"
      className={`iso-stage-bg relative flex flex-col justify-between rounded-xl overflow-hidden min-h-[370px] flex-1 ${
        paused ? 'paused-anim' : ''
      }`}
    >
      {/* Top HUD Bar + Controls — 2x2 grid on mobile, single crisp row on desktop */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap items-stretch sm:items-start justify-between gap-2 p-3">
        <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-stretch gap-1.5 flex-1 min-w-0">
          {metrics.map((metric) => {
            const valueColor =
              metric.tone === 'critical'
                ? 'text-[var(--rust)]'
                : metric.tone === 'warning'
                  ? 'text-amber-700 dark:text-amber-300'
                  : metric.tone === 'positive'
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-[var(--ink)]';

            return (
              <div
                key={`${stepKey}-${metric.id}`}
                className={`sm:flex-1 sm:min-w-[82px] sm:max-w-[148px] rounded-lg border border-[var(--line-strong)] bg-[var(--surface-elevated)]/92 px-2 py-1.5 backdrop-blur-[2px] ${
                  metric.changed ? 'animate-chip-flash' : ''
                }`}
              >
                <div className="font-mono-tech text-[9.5px] font-medium text-[var(--muted)] leading-tight truncate">
                  {metric.label}
                </div>
                <div
                  className={`font-mono-tech text-[12.5px] font-bold leading-snug mt-0.5 truncate animate-value-in ${valueColor}`}
                >
                  {metric.value}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay animation"
            className="tactile-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] px-2.5 py-1.5 font-mono-tech text-[11.5px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay</span>
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume animation' : 'Pause animation'}
            className={`tactile-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono-tech text-[11.5px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer ${
              paused ? 'bg-[var(--green)]' : 'bg-[var(--surface-elevated)]'
            }`}
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Isometric Interactive SVG Canvas */}
      <div className="relative flex-1 flex items-center justify-center px-2 py-1 min-h-[270px]">
        <svg
          key={`${stepKey}-${replayKey}`}
          viewBox="0 0 760 415"
          role="img"
          aria-label="Interactive isometric Costorah AINEB architecture diagram"
          className="w-full h-full max-h-[415px] select-none"
        >
          <defs>
            {/* 30-degree Isometric Diamond Grid Pattern */}
            <pattern
              id="iso-diamond-grid"
              width="48"
              height="27.71"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 48 13.85 L 24 27.71 L 0 13.85 Z"
                fill="none"
                stroke="var(--grid-line)"
                strokeWidth="0.9"
              />
            </pattern>

            <radialGradient id="iso-vignette" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="white" stopOpacity="1" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>

            <mask id="iso-grid-mask">
              <rect width="760" height="415" fill="url(#iso-vignette)" />
            </mask>

            <marker
              id="arrow-ink"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={ink} />
            </marker>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={mutedEdge} />
            </marker>
          </defs>

          {/* Subtle Isometric Drafting Grid */}
          <rect
            x="20"
            y="8"
            width="720"
            height="398"
            fill="url(#iso-diamond-grid)"
            mask="url(#iso-grid-mask)"
          />

          {/* Connector Edges + Animated Packets */}
          {edges.map((edge, idx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;

            const { d, midX, midY } = computeEdgePath(from, to, edge.curveOffset ?? 0);
            const strokeColor = edge.dashed ? mutedEdge : ink;
            const packetStyle = edge.packet ? PACKET_COLORS[edge.packet] : null;
            const durSec = `${2.0 + (idx % 3) * 0.35}s`;
            const beginSec = `${idx * 0.28}s`;
            const reverseBeginSec = `${idx * 0.28 + 0.95}s`;

            return (
              <g key={edge.id}>
                <path
                  id={`path-${stepKey}-${edge.id}`}
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={edge.dashed ? '1.45' : '1.75'}
                  strokeDasharray={edge.dashed ? '5 5' : undefined}
                  markerEnd={edge.dashed ? 'url(#arrow-muted)' : 'url(#arrow-ink)'}
                  markerStart={
                    edge.bidirectional
                      ? edge.dashed
                        ? 'url(#arrow-muted)'
                        : 'url(#arrow-ink)'
                      : undefined
                  }
                  className={edge.dashed && !paused ? 'animate-dash-flow' : undefined}
                />

                {/* Animated Packet Dot(s) via CSS offset-path (never renders at 0,0 and freezes in place on Pause) */}
                {packetStyle && (
                  <>
                    <circle
                      r="5"
                      fill={packetStyle.fill}
                      stroke={packetStyle.stroke}
                      strokeWidth="1.5"
                      className="packet-dot"
                      style={{
                        offsetPath: `path("${d}")`,
                        animation: `packet-travel ${durSec} linear ${beginSec} infinite`,
                      }}
                    />
                    {edge.bidirectional && (
                      <circle
                        r="4.5"
                        fill={PACKET_COLORS.control.fill}
                        stroke={packetStyle.stroke}
                        strokeWidth="1.4"
                        className="packet-dot"
                        style={{
                          offsetPath: `path("${d}")`,
                          animation: `packet-travel-reverse ${durSec} linear ${reverseBeginSec} infinite`,
                        }}
                      />
                    )}
                  </>
                )}

                {/* Edge Label Pill */}
                {edge.label && (
                  <g transform={`translate(${midX}, ${midY + 18})`}>
                    <rect
                      x={-Math.max(38, edge.label.length * 3.45)}
                      y="-10.5"
                      width={Math.max(76, edge.label.length * 6.9)}
                      height="21"
                      rx="10.5"
                      fill={labelBg}
                      stroke={edge.dashed ? mutedEdge : ink}
                      strokeWidth="1.25"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9.8"
                      fontWeight="600"
                      fontFamily="var(--font-mono)"
                      fill={ink}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Isometric Nodes */}
          {nodes.map((node) => (
            <IsometricNodeShape key={node.id} node={node} isDark={isDark} />
          ))}
        </svg>
      </div>

      {/* Bottom Legend Bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pb-2.5 pt-1 text-xs font-mono-tech text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-4">
          {legend.map((item) => (
            <span key={item.kind} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--ink)]"
                style={{ backgroundColor: PACKET_COLORS[item.kind].fill }}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
        <span className="hidden sm:inline text-[11px] text-[var(--muted-2)]">
          Isometric AINEB Pipeline View
        </span>
      </div>
    </div>
  );
};
