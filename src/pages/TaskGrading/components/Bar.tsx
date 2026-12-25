import React from 'react';

/** A horizontal bar on a light track. `value` is between 0 and 1. */
const Bar: React.FC<{ value: number; color: string; height?: number }> = ({
  value,
  color,
  height = 10,
}) => (
  <div style={{ background: '#f5f5f5', borderRadius: 2, height, flex: 1, minWidth: 0 }}>
    <div
      style={{
        width: `${Math.min(1, Math.max(0, value)) * 100}%`,
        height: '100%',
        background: color,
        borderRadius: '0 4px 4px 0',
      }}
    />
  </div>
);

export default Bar;
