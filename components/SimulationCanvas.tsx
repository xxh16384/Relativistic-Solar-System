
import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { SimulationState, Vector2, PlanetData, MoonData } from '../types';
import { PLANETS, getPlanetPosition, getMoonPosition, calculateDistortion, AU_IN_KM } from '../utils/astronomy';

interface Props {
  state: SimulationState;
  onUpdateDate: (date: Date) => void;
  setOffset: (offset: Vector2) => void;
  setScale: (scale: number) => void;
}

// Helper interface for rendering
interface RenderableBody {
    name: string;
    type: 'star' | 'planet' | 'moon';
    color: string;
    radiusKm: number;
    massKg: number;
    pos: Vector2;
    parentPos?: Vector2; // For moons
    orbitRadiusAU?: number; // For orbit lines
    eccentricity?: number;
}

const SimulationCanvas: React.FC<Props> = ({ state, onUpdateDate, setOffset, setScale }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>();
  const lastTimeRef = useRef<number>();
  
  // Local accumulator for smooth physics independent of React render cycle
  const simulationDateRef = useRef<Date>(state.currentDate);

  // Sync local ref if prop changes significantly (e.g. user manually changed date or reset)
  useEffect(() => {
    const diff = Math.abs(state.currentDate.getTime() - simulationDateRef.current.getTime());
    // If diff is large (e.g. > 12 hours) or if the user paused/picked a date, sync it.
    // We check > 0.5 day to avoid jitter during fast forward, but if user picks a date
    // the state updates and we need to snap to it.
    if (diff > 86400000 * 0.5 || !state.isPlaying) {
      simulationDateRef.current = state.currentDate;
    }
  }, [state.currentDate, state.isPlaying]);

  // Local interaction state
  const isDragging = useRef(false);
  const lastMousePos = useRef<Vector2>({ x: 0, y: 0 });

  // Generate stars once
  const stars = useMemo(() => {
    const starCount = 400;
    const arr = [];
    for(let i=0; i<starCount; i++) {
        arr.push({
            x: (Math.random() - 0.5) * 3000,
            y: (Math.random() - 0.5) * 3000,
            size: Math.random() * 1.5,
            opacity: Math.random() * 0.8 + 0.2
        });
    }
    return arr;
  }, []);

  const computeAllBodies = useCallback((date: Date): RenderableBody[] => {
    const bodies: RenderableBody[] = [];
    
    PLANETS.forEach(p => {
        const pPos = getPlanetPosition(p, date);
        
        // Add Planet
        bodies.push({
            name: p.name,
            type: p.name === 'Sun' ? 'star' : 'planet',
            color: p.color,
            radiusKm: p.radiusKm,
            massKg: p.massKg,
            pos: pPos,
            orbitRadiusAU: p.orbitRadiusAU,
            eccentricity: p.eccentricity
        });

        // Add Moons
        if (p.moons) {
            p.moons.forEach(m => {
                const mPos = getMoonPosition(m, pPos, date);
                bodies.push({
                    name: m.name,
                    type: 'moon',
                    color: m.color,
                    radiusKm: m.radiusKm,
                    massKg: m.massKg,
                    pos: mPos,
                    parentPos: pPos
                });
            });
        }
    });
    return bodies;
  }, []);

  const drawGrid = (
      ctx: CanvasRenderingContext2D, 
      width: number, 
      height: number, 
      bodies: RenderableBody[],
      scale: number,
      offset: Vector2,
      strength: number,
      gridSpacing: number
  ) => {
    ctx.strokeStyle = '#1e293b'; 
    ctx.lineWidth = 1;
    ctx.beginPath();

    // PERFORMANCE OPTIMIZATION: Viewport Culling
    const halfWidthAU = (width / 2) / scale;
    const halfHeightAU = (height / 2) / scale;
    
    const centerX_AU = -offset.x;
    const centerY_AU = -offset.y;

    // Visible range in AU
    const visibleMinX = centerX_AU - halfWidthAU;
    const visibleMaxX = centerX_AU + halfWidthAU;
    const visibleMinY = centerY_AU - halfHeightAU;
    const visibleMaxY = centerY_AU + halfHeightAU;

    // Add a buffer to ensure we draw lines that might curve into the screen
    const buffer = 8.0; 
    const MAX_RANGE = 80;

    const startX = Math.max(-MAX_RANGE, Math.floor((visibleMinX - buffer) / gridSpacing) * gridSpacing);
    const endX = Math.min(MAX_RANGE, Math.ceil((visibleMaxX + buffer) / gridSpacing) * gridSpacing);
    const startY = Math.max(-MAX_RANGE, Math.floor((visibleMinY - buffer) / gridSpacing) * gridSpacing);
    const endY = Math.min(MAX_RANGE, Math.ceil((visibleMaxY + buffer) / gridSpacing) * gridSpacing);

    // Extract gravity sources for calculation
    const gravityBodies = bodies.map(b => ({ pos: b.pos, mass: b.massKg }));
    
    // Transform function
    const transform = (x: number, y: number) => {
        const distorted = calculateDistortion({x, y}, gravityBodies, strength);
        return {
            x: width/2 + (distorted.x + offset.x) * scale,
            y: height/2 + (distorted.y + offset.y) * scale
        };
    };

    // ADAPTIVE SUBDIVISION LOGIC
    // Calculate how many segments we need based on distance to nearest gravity well.
    // Close to planet/sun = High detail (many segments).
    // Deep space = Low detail (1 segment).
    const getAdaptiveSegments = (x: number, y: number): number => {
        let minDistSq = Infinity;
        // Check distance to Sun (usually index 0) and Jupiter (largest planet) 
        // Or check all - iterating <20 bodies is very cheap compared to canvas draw
        for(let i=0; i<gravityBodies.length; i++) {
            const body = gravityBodies[i];
            // Skip tiny moons for grid optimization to save CPU, only care about heavy stuff
            if (body.mass < 1e23) continue;

            const dx = x - body.pos.x;
            const dy = y - body.pos.y;
            const dSq = dx*dx + dy*dy;
            if (dSq < minDistSq) minDistSq = dSq;
        }

        // Adaptive thresholds (Distance in AU squared)
        // < 1 AU distance: Ultra High (30 segments)
        if (minDistSq < 1.0) return 30;
        // < 3 AU distance: High (15 segments)
        if (minDistSq < 9.0) return 15;
        // < 8 AU distance: Medium (6 segments)
        if (minDistSq < 64.0) return 6;
        // Far away: Low (1 segment = straight line)
        return 1;
    };

    // Vertical lines (constant X, varying Y)
    for (let x = startX; x <= endX; x += gridSpacing) {
        const currentX = Math.round(x * 100) / 100;
        let started = false;
        
        for (let y = startY; y < endY; y += gridSpacing) {
            // Determine detail level for this cell based on its center point
            const segments = getAdaptiveSegments(currentX, y + gridSpacing * 0.5);

            for (let s = 0; s < segments; s++) {
                const t1 = s / segments;
                const t2 = (s + 1) / segments;
                
                const y1 = y + t1 * gridSpacing;
                const y2 = y + t2 * gridSpacing;

                const p1 = transform(currentX, y1);
                const p2 = transform(currentX, y2);
                
                if (!started) { ctx.moveTo(p1.x, p1.y); started = true; }
                ctx.lineTo(p2.x, p2.y);
            }
        }
    }

    // Horizontal lines (constant Y, varying X)
    for (let y = startY; y <= endY; y += gridSpacing) {
        const currentY = Math.round(y * 100) / 100;
        let started = false;
        for (let x = startX; x < endX; x += gridSpacing) {
            // Determine detail level
            const segments = getAdaptiveSegments(x + gridSpacing * 0.5, currentY);

            for (let s = 0; s < segments; s++) {
                const t1 = s / segments;
                const t2 = (s + 1) / segments;

                const x1 = x + t1 * gridSpacing;
                const x2 = x + t2 * gridSpacing;

                const p1 = transform(x1, currentY);
                const p2 = transform(x2, currentY);

                if (!started) { ctx.moveTo(p1.x, p1.y); started = true; }
                ctx.lineTo(p2.x, p2.y);
             }
        }
    }
    ctx.stroke();
  };

  const animate = (time: number) => {
    if (lastTimeRef.current === undefined) {
        lastTimeRef.current = time;
    }
    
    const dt = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    // Update Simulation Time locally
    if (state.isPlaying) {
        const dayDelta = dt * state.speedMultiplier;
        const nextTime = simulationDateRef.current.getTime() + dayDelta * 86400000;
        simulationDateRef.current = new Date(nextTime);
        
        onUpdateDate(simulationDateRef.current);
    }

    const canvas = canvasRef.current;
    if (!canvas || !containerRef.current) {
        requestRef.current = requestAnimationFrame(animate);
        return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        requestRef.current = requestAnimationFrame(animate);
        return;
    }

    // Handle Resize
    const dpr = window.devicePixelRatio || 1;
    const rect = containerRef.current.getBoundingClientRect();
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
    }

    const width = rect.width;
    const height = rect.height;

    // --- RENDER ---
    
    // 1. Background
    ctx.fillStyle = '#020617'; 
    ctx.fillRect(0, 0, width, height);

    // Sun Glow Gradient
    const sunScrX = width/2 + (state.offset.x) * state.scale;
    const sunScrY = height/2 + (state.offset.y) * state.scale;
    
    const gradient = ctx.createRadialGradient(sunScrX, sunScrY, 10, sunScrX, sunScrY, Math.max(width, height) * 0.8);
    gradient.addColorStop(0, '#1e1b4b'); 
    gradient.addColorStop(0.4, '#020617'); 
    gradient.addColorStop(1, '#000000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Stars
    ctx.fillStyle = '#ffffff';
    stars.forEach(star => {
        ctx.globalAlpha = star.opacity;
        ctx.beginPath();
        ctx.arc((star.x + width/2) % width, (star.y + height/2) % height, star.size, 0, Math.PI*2);
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // 2. Physics & Grid
    const bodies = computeAllBodies(simulationDateRef.current);

    if (state.showGrid) {
        drawGrid(ctx, width, height, bodies, state.scale, state.offset, state.gridDistortionStrength, state.gridSpacing);
    }

    // 3. Orbits
    if (state.showOrbits) {
        ctx.lineWidth = 1;
        bodies.forEach(body => {
            if (body.type === 'planet' && body.orbitRadiusAU && body.eccentricity !== undefined) {
                // Planet Orbit
                ctx.beginPath();
                ctx.strokeStyle = `${body.color}33`; 
                const steps = 100;
                for (let i = 0; i <= steps; i++) {
                    const angle = (i / steps) * 2 * Math.PI;
                    const r = (body.orbitRadiusAU * (1 - body.eccentricity**2)) / (1 + body.eccentricity * Math.cos(angle));
                    const x = r * Math.cos(angle);
                    const y = r * Math.sin(angle);
                    
                    const scrX = width/2 + (x + state.offset.x) * state.scale;
                    const scrY = height/2 + (y + state.offset.y) * state.scale;
                    
                    if (i === 0) ctx.moveTo(scrX, scrY);
                    else ctx.lineTo(scrX, scrY);
                }
                ctx.stroke();
            } else if (body.type === 'moon' && body.parentPos) {
                 // Moon Orbit (Simplified circle)
                 // Only draw moon orbits if zoomed in enough, otherwise it clutters
                 if (state.scale > 100) {
                     const scrParentX = width/2 + (body.parentPos.x + state.offset.x) * state.scale;
                     const scrParentY = height/2 + (body.parentPos.y + state.offset.y) * state.scale;
                     
                     // Calculate orbit radius in pixels
                     // Distance from parent
                     const dx = body.pos.x - body.parentPos.x;
                     const dy = body.pos.y - body.parentPos.y;
                     const rPixels = Math.sqrt(dx*dx + dy*dy) * state.scale;
                     
                     ctx.beginPath();
                     ctx.strokeStyle = `${body.color}22`;
                     ctx.arc(scrParentX, scrParentY, rPixels, 0, Math.PI * 2);
                     ctx.stroke();
                 }
            }
        });
    }

    // 4. Bodies
    bodies.forEach(body => {
        const x = width/2 + (body.pos.x + state.offset.x) * state.scale;
        const y = height/2 + (body.pos.y + state.offset.y) * state.scale;

        // Skip if way offscreen
        if (x < -100 || x > width + 100 || y < -100 || y > height + 100) return;

        let r = 0;

        if (state.planetSizeMode === 'true') {
            // True Scale
            const rAU = body.radiusKm / AU_IN_KM;
            r = rAU * state.scale;
            // Ensure at least a sub-pixel dot if visible at all? 
            // We'll enforce a minimum of 0.5px so it's not totally invisible if it renders
            r = Math.max(0.5, r);
        } else {
            // Screen Scale (Iconic)
            if (body.type === 'star') {
                r = 20;
            } else if (body.type === 'planet') {
                // Logarithmic scaling base
                r = Math.max(3, Math.log(body.radiusKm) * 0.8);
            } else {
                // Moon
                r = Math.max(1.5, Math.log(body.radiusKm) * 0.6);
            }
        }

        // Shadow/Glow
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = body.color;

        if (body.type === 'star') {
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 30;
        } else {
            ctx.shadowBlur = 0;
        }

        ctx.fill();
        ctx.shadowBlur = 0;

        // Labels
        if (state.showLabels) {
            // Only show moon labels if zoomed in
            if (body.type !== 'moon' || state.scale > 200) {
                ctx.fillStyle = body.type === 'moon' ? '#64748b' : '#94a3b8';
                ctx.font = body.type === 'moon' ? '9px Inter' : '11px Inter';
                ctx.fillText(body.name, x + r + 4, y + 3);
            }
        }
    });

    requestRef.current = requestAnimationFrame(animate);
  };

  // Start/Stop Loop
  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [state.isPlaying, state.speedMultiplier, state.scale, state.offset, state.showGrid, state.showOrbits, state.showLabels, state.gridDistortionStrength, state.planetSizeMode, state.gridSpacing]); 

  // Mouse Handlers
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomIntensity = 0.001;
    const newScale = Math.max(5, Math.min(20000, state.scale * (1 - e.deltaY * zoomIntensity)));
    setScale(newScale);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging.current) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        
        setOffset({
            x: state.offset.x + dx / state.scale,
            y: state.offset.y + dy / state.scale
        });
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  return (
    <div 
        ref={containerRef} 
        className="w-full h-full relative overflow-hidden cursor-move bg-black touch-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

export default SimulationCanvas;
