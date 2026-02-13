import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { THEME_COLORS } from '../constants';

// Mock data generator for the chart
const generateData = (baseVal: number, variance: number) => {
  return Array.from({ length: 12 }, (_, i) => ({
    time: `${i * 2}:00`,
    value: Math.floor(baseVal + (Math.random() * variance) - (variance / 2))
  }));
};

interface VitalsChartProps {
  type: 'heartRate' | 'stress';
}

const VitalsChart: React.FC<VitalsChartProps> = ({ type }) => {
  const data = React.useMemo(() => 
    type === 'heartRate' ? generateData(80, 40) : generateData(40, 30), 
  [type]);

  const color = type === 'heartRate' ? '#ef4444' : '#00A3FF';
  const label = type === 'heartRate' ? 'Heart Rate (BPM)' : 'Stress Level';

  return (
    <div className="w-full h-48 mt-4">
      <h4 className="text-xs text-guardian-textSecondary uppercase tracking-widest mb-2 font-semibold">{label}</h4>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis 
            dataKey="time" 
            stroke="rgba(255,255,255,0.3)" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.3)" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
            domain={['dataMin - 10', 'dataMax + 10']}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#0A0E14', 
              border: '1px solid rgba(255,255,255,0.1)', 
              borderRadius: '8px',
              color: '#fff'
            }}
            itemStyle={{ color: color }}
          />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={color} 
            strokeWidth={3} 
            dot={{ r: 4, fill: color, strokeWidth: 0 }} 
            activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default VitalsChart;