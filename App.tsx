
import React, { useState } from 'react';
import SimulationCanvas from './components/SimulationCanvas';
import Controls from './components/Controls';
import { SimulationState, Vector2 } from './types';

function App() {
  const [state, setState] = useState<SimulationState>({
    currentDate: new Date(),
    speedMultiplier: 1.0, // 1 real day per second
    isPlaying: true,
    scale: 40, // 40 pixels per AU default
    offset: { x: 0, y: 0 },
    showGrid: true,
    showOrbits: true,
    showLabels: true,
    gridDistortionStrength: 2.5,
    planetSizeMode: 'screen', // Default to iconic size so user sees planets
    gridSpacing: 1.0, // Default 1 AU grid
  });

  const updateState = (updates: Partial<SimulationState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  return (
    <div className="w-screen h-screen bg-black overflow-hidden font-sans">
      <SimulationCanvas 
        state={state}
        onUpdateDate={(date) => updateState({ currentDate: date })}
        setOffset={(offset: Vector2) => updateState({ offset })}
        setScale={(scale: number) => updateState({ scale })}
      />
      
      <div className="absolute top-0 left-0 p-6 pointer-events-none z-10">
        <h1 className="text-3xl font-bold text-white tracking-tight drop-shadow-md">
          Solar System <span className="text-blue-500">Relativity</span>
        </h1>
        <p className="text-gray-400 text-sm mt-1 max-w-xs">
          Interactive N-Body visualization with General Relativity spatial distortion grid.
        </p>
      </div>

      <Controls state={state} dispatch={updateState} />
    </div>
  );
}

export default App;
