import React, { useState } from 'react';
import { SentimentDataPoint } from '../types';

interface SentimentChartProps {
  data: SentimentDataPoint[];
}

export const SentimentChart: React.FC<SentimentChartProps> = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) return null;

  // Chart Dimensions
  const width = 800;
  const height = 200;
  const padding = { top: 20, right: 30, bottom: 40, left: 40 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  // Scales
  const getX = (index: number) => padding.left + (index / (data.length - 1)) * graphWidth;
  const getY = (score: number) => padding.top + graphHeight - (score / 100) * graphHeight;

  // Generate Path
  const points = data.map((d, i) => `${getX(i)},${getY(d.score)}`).join(' ');

  // Gradient ID
  const gradientId = "sentiment-gradient";

  return (
    <div className="w-full h-full select-none">
      <div className="relative w-full aspect-[4/1] min-h-[200px]">
        <svg 
          viewBox={`0 0 ${width} ${height}`} 
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid Lines (Horizontal) */}
          {[0, 25, 50, 75, 100].map((tick) => (
            <g key={tick}>
              <line 
                x1={padding.left} 
                y1={getY(tick)} 
                x2={width - padding.right} 
                y2={getY(tick)} 
                stroke="#e2e8f0" 
                strokeWidth="1" 
                strokeDasharray="4 4"
              />
              <text 
                x={padding.left - 10} 
                y={getY(tick) + 4} 
                textAnchor="end" 
                className="text-[10px] fill-slate-400 font-medium"
              >
                {tick}
              </text>
            </g>
          ))}

          {/* Area Fill */}
          <path
            d={`${points} L ${getX(data.length - 1)},${height - padding.bottom} L ${padding.left},${height - padding.bottom} Z`}
            fill={`url(#${gradientId})`}
          />

          {/* Line */}
          <polyline
            points={points}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points (Interactive) */}
          {data.map((d, i) => (
            <g 
              key={i} 
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-crosshair"
            >
              {/* Invisible large target for easier hovering */}
              <circle cx={getX(i)} cy={getY(d.score)} r="12" fill="transparent" />
              
              {/* Visible dot */}
              <circle 
                cx={getX(i)} 
                cy={getY(d.score)} 
                r={hoveredIndex === i ? 6 : 4} 
                fill={hoveredIndex === i ? "#2563eb" : "#fff"} 
                stroke="#3b82f6" 
                strokeWidth="2"
                className="transition-all duration-200"
              />
            </g>
          ))}

          {/* X Axis Labels */}
          {data.map((d, i) => {
            // Show every 4th label to avoid clutter, but always show the last one
            if (i % 4 === 0 || i === data.length - 1) {
              return (
                <text
                  key={i}
                  x={getX(i)}
                  y={height - 10}
                  textAnchor="middle"
                  className="text-[10px] fill-slate-400 font-medium"
                >
                  {d.month}
                </text>
              );
            }
            return null;
          })}
        </svg>

        {/* Tooltip */}
        {hoveredIndex !== null && (
          <div 
            className="absolute bg-slate-900 text-white text-xs rounded-lg py-1 px-2 pointer-events-none shadow-xl z-10 transform -translate-x-1/2 -translate-y-full mb-2 whitespace-nowrap"
            style={{ 
              left: `${(hoveredIndex / (data.length - 1)) * 100}%`, // Approximate percent position
              top: `${100 - data[hoveredIndex].score}%` // Approximate Y position
            }}
          >
            <div className="font-semibold">{data[hoveredIndex].month}</div>
            <div>Score: {data[hoveredIndex].score}</div>
            {data[hoveredIndex].reason && (
              <div className="text-slate-300 text-[10px] mt-1 max-w-[120px] whitespace-normal">
                {data[hoveredIndex].reason}
              </div>
            )}
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1 w-2 h-2 bg-slate-900 rotate-45"></div>
          </div>
        )}
      </div>
    </div>
  );
};