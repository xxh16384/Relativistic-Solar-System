
import React from 'react';
import { Play, Pause, FastForward, Rewind, Calendar, Grid, Radio, Layers, RotateCcw, Scaling, Maximize } from 'lucide-react';
import { SimulationState } from '../types';

interface Props {
  state: SimulationState;
  dispatch: React.Dispatch<Partial<SimulationState>>;
}

const Controls: React.FC<Props> = ({ state, dispatch }) => {
  
  // Format for date input value YYYY-MM-DD
  const dateValue = state.currentDate.toISOString().split('T')[0];

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = new Date(e.target.value);
    if (!isNaN(newDate.getTime())) {
        // preserve current time of day if we wanted to, but resetting to 00:00 is fine for astronomy
        dispatch({ currentDate: newDate });
    }
  };

  return (
    <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-gray-900/80 backdrop-blur-md border border-gray-700 text-white p-4 rounded-2xl shadow-2xl w-[90%] max-w-3xl flex flex-col gap-4 z-10 transition-all hover:bg-gray-900/90">
      
      {/* Top Row: Playback & Date */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        
        <div className="flex items-center gap-2">
           <button 
             onClick={() => dispatch({ isPlaying: !state.isPlaying })}
             className="p-3 bg-blue-600 hover:bg-blue-500 rounded-full transition-colors shadow-lg shadow-blue-900/50"
           >
             {state.isPlaying ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" className="ml-1"/>}
           </button>
           
           <div className="flex flex-col ml-2 group relative">
             <label className="text-xs text-gray-400 font-medium tracking-wider mb-0.5 flex items-center gap-1">
                <Calendar size={10} className="text-blue-400"/> SIMULATION DATE
             </label>
             <input 
                type="date"
                value={dateValue}
                onChange={handleDateChange}
                className="bg-transparent text-lg font-mono font-bold text-blue-200 focus:outline-none focus:text-white [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer"
             />
             <div className="absolute inset-0 pointer-events-none border-b border-transparent group-hover:border-blue-500/50 transition-colors" />
           </div>
        </div>

        <div className="flex items-center gap-4 bg-gray-800/50 p-2 rounded-lg">
           <button 
             onClick={() => dispatch({ speedMultiplier: state.speedMultiplier * 0.5 })}
             className="p-2 hover:text-blue-400 transition-colors"
             title="Slower"
           >
             <Rewind size={20} />
           </button>
           <div className="text-center min-w-[80px]">
             <span className="text-xs text-gray-400 block">SPEED</span>
             <span className="font-mono text-sm">{state.speedMultiplier.toFixed(1)} days/s</span>
           </div>
           <button 
             onClick={() => dispatch({ speedMultiplier: state.speedMultiplier * 2 })}
             className="p-2 hover:text-blue-400 transition-colors"
             title="Faster"
           >
             <FastForward size={20} />
           </button>
        </div>
      </div>

      <div className="h-px bg-gray-700/50 w-full" />

      {/* Middle Row: View Options */}
      <div className="flex items-center justify-between gap-4 text-sm flex-wrap">
        
        <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer group">
                <div 
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${state.showGrid ? 'bg-blue-500 border-blue-500' : 'border-gray-500'}`}
                    onClick={() => dispatch({ showGrid: !state.showGrid })}
                >
                    {state.showGrid && <div className="w-2 h-2 bg-white rounded-sm" />}
                </div>
                <span className="group-hover:text-white text-gray-300 select-none flex items-center gap-1"><Grid size={14}/> Grid</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer group">
                <div 
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${state.showOrbits ? 'bg-blue-500 border-blue-500' : 'border-gray-500'}`}
                    onClick={() => dispatch({ showOrbits: !state.showOrbits })}
                >
                    {state.showOrbits && <div className="w-2 h-2 bg-white rounded-sm" />}
                </div>
                <span className="group-hover:text-white text-gray-300 select-none flex items-center gap-1"><Radio size={14}/> Orbits</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer group">
                <div 
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${state.showLabels ? 'bg-blue-500 border-blue-500' : 'border-gray-500'}`}
                    onClick={() => dispatch({ showLabels: !state.showLabels })}
                >
                    {state.showLabels && <div className="w-2 h-2 bg-white rounded-sm" />}
                </div>
                <span className="group-hover:text-white text-gray-300 select-none flex items-center gap-1"><Layers size={14}/> Labels</span>
            </label>
        </div>

        {/* Planet Size Toggle */}
        <div className="flex items-center bg-gray-800 rounded-lg p-1">
            <button
                onClick={() => dispatch({ planetSizeMode: 'screen' })}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${state.planetSizeMode === 'screen' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
                Icon Size
            </button>
            <button
                onClick={() => dispatch({ planetSizeMode: 'true' })}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${state.planetSizeMode === 'true' ? 'bg-blue-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
                True Size
            </button>
        </div>

        <button 
            onClick={() => dispatch({ scale: 100, offset: {x: 0, y: 0} })}
            className="text-xs flex items-center gap-1 text-gray-400 hover:text-white transition-colors ml-auto"
        >
            <RotateCcw size={12}/> Reset View
        </button>

      </div>

      <div className="h-px bg-gray-700/50 w-full" />

      {/* Bottom Row: Sliders */}
      <div className="grid grid-cols-2 gap-6">
          <div className="flex items-center gap-2">
            <span className="text-gray-400 whitespace-nowrap text-xs flex items-center gap-1"><Maximize size={12}/> Grid Scale (AU)</span>
            <input 
                type="range" 
                min="0.2" 
                max="5" 
                step="0.1"
                value={state.gridSpacing}
                onChange={(e) => dispatch({ gridSpacing: parseFloat(e.target.value) })}
                className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <span className="text-xs font-mono text-gray-500 w-8 text-right">{state.gridSpacing.toFixed(1)}</span>
        </div>

        <div className="flex items-center gap-2">
            <span className="text-gray-400 whitespace-nowrap text-xs flex items-center gap-1"><Scaling size={12}/> Gravity Warp</span>
            <input 
                type="range" 
                min="0" 
                max="10" 
                step="0.5"
                value={state.gridDistortionStrength}
                onChange={(e) => dispatch({ gridDistortionStrength: parseFloat(e.target.value) })}
                className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
             <span className="text-xs font-mono text-gray-500 w-8 text-right">{state.gridDistortionStrength.toFixed(1)}</span>
        </div>
      </div>

    </div>
  );
};

export default Controls;
