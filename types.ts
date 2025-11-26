
export interface Vector2 {
  x: number;
  y: number;
}

export interface MoonData {
  name: string;
  color: string;
  radiusKm: number;
  orbitRadiusKm: number; // Distance from parent planet in km
  orbitalPeriodDays: number;
  massKg: number;
  offsetAngle: number; // Initial angle
}

export interface PlanetData {
  name: string;
  color: string;
  radiusKm: number; // Actual radius in km
  orbitRadiusAU: number; // Semi-major axis in AU
  eccentricity: number;
  orbitalPeriodDays: number;
  massKg: number;
  // Keplerian elements needed for position at time
  meanAnomalyAtEpoch: number; // Degrees
  epoch: number; // J2000
  moons?: MoonData[];
}

export interface SimulationState {
  currentDate: Date;
  speedMultiplier: number; // Days per second
  isPlaying: boolean;
  scale: number; // Pixels per AU
  offset: Vector2; // Camera center offset
  showGrid: boolean;
  showOrbits: boolean;
  showLabels: boolean;
  gridDistortionStrength: number;
  planetSizeMode: 'screen' | 'true'; // New: Control planet rendering size
  gridSpacing: number; // New: Grid size in AU
}
