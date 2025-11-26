
import { PlanetData, Vector2, MoonData } from '../types';

export const AU_IN_KM = 149597870.7;
export const G = 6.67430e-11;
export const SOLAR_MASS = 1.989e30;

// Planet data (Simplified Keplerian elements relative to J2000)
export const PLANETS: PlanetData[] = [
  {
    name: "Sun",
    color: "#fbbf24",
    radiusKm: 696340,
    orbitRadiusAU: 0,
    eccentricity: 0,
    orbitalPeriodDays: 1,
    massKg: 1.989e30,
    meanAnomalyAtEpoch: 0,
    epoch: 2451545.0,
  },
  {
    name: "Mercury",
    color: "#a3a3a3",
    radiusKm: 2439.7,
    orbitRadiusAU: 0.387,
    eccentricity: 0.2056,
    orbitalPeriodDays: 87.97,
    massKg: 3.285e23,
    meanAnomalyAtEpoch: 174.796,
    epoch: 2451545.0,
  },
  {
    name: "Venus",
    color: "#eab308",
    radiusKm: 6051.8,
    orbitRadiusAU: 0.723,
    eccentricity: 0.0067,
    orbitalPeriodDays: 224.7,
    massKg: 4.867e24,
    meanAnomalyAtEpoch: 50.115,
    epoch: 2451545.0,
  },
  {
    name: "Earth",
    color: "#3b82f6",
    radiusKm: 6371,
    orbitRadiusAU: 1.000,
    eccentricity: 0.0167,
    orbitalPeriodDays: 365.256,
    massKg: 5.972e24,
    meanAnomalyAtEpoch: 358.617,
    epoch: 2451545.0,
    moons: [
      {
        name: "Moon",
        color: "#cbd5e1",
        radiusKm: 1737,
        orbitRadiusKm: 384400,
        orbitalPeriodDays: 27.32,
        massKg: 7.34e22,
        offsetAngle: 0
      }
    ]
  },
  {
    name: "Mars",
    color: "#ef4444",
    radiusKm: 3389.5,
    orbitRadiusAU: 1.524,
    eccentricity: 0.0934,
    orbitalPeriodDays: 686.98,
    massKg: 6.39e23,
    meanAnomalyAtEpoch: 19.412,
    epoch: 2451545.0,
    moons: [
      { name: "Phobos", color: "#aa8888", radiusKm: 11, orbitRadiusKm: 9376, orbitalPeriodDays: 0.318, massKg: 1e16, offsetAngle: 0 },
      { name: "Deimos", color: "#aa8888", radiusKm: 6, orbitRadiusKm: 23463, orbitalPeriodDays: 1.263, massKg: 1e15, offsetAngle: 2 }
    ]
  },
  {
    name: "Jupiter",
    color: "#d97706",
    radiusKm: 69911,
    orbitRadiusAU: 5.203,
    eccentricity: 0.0489,
    orbitalPeriodDays: 4332.59,
    massKg: 1.898e27,
    meanAnomalyAtEpoch: 20.020,
    epoch: 2451545.0,
    moons: [
      { name: "Io", color: "#fcd34d", radiusKm: 1821, orbitRadiusKm: 421700, orbitalPeriodDays: 1.769, massKg: 8.93e22, offsetAngle: 0 },
      { name: "Europa", color: "#e0f2fe", radiusKm: 1560, orbitRadiusKm: 671034, orbitalPeriodDays: 3.551, massKg: 4.8e22, offsetAngle: 1 },
      { name: "Ganymede", color: "#9ca3af", radiusKm: 2634, orbitRadiusKm: 1070412, orbitalPeriodDays: 7.154, massKg: 1.48e23, offsetAngle: 2 },
      { name: "Callisto", color: "#4b5563", radiusKm: 2410, orbitRadiusKm: 1882709, orbitalPeriodDays: 16.689, massKg: 1.08e23, offsetAngle: 3 }
    ]
  },
  {
    name: "Saturn",
    color: "#fde047",
    radiusKm: 58232,
    orbitRadiusAU: 9.537,
    eccentricity: 0.0565,
    orbitalPeriodDays: 10759.22,
    massKg: 5.683e26,
    meanAnomalyAtEpoch: 317.020,
    epoch: 2451545.0,
    moons: [
        { name: "Titan", color: "#fbbf24", radiusKm: 2574, orbitRadiusKm: 1221870, orbitalPeriodDays: 15.945, massKg: 1.34e23, offsetAngle: 0 }
    ]
  },
  {
    name: "Uranus",
    color: "#22d3ee",
    radiusKm: 25362,
    orbitRadiusAU: 19.191,
    eccentricity: 0.0463,
    orbitalPeriodDays: 30688.5,
    massKg: 8.681e25,
    meanAnomalyAtEpoch: 141.049,
    epoch: 2451545.0,
  },
  {
    name: "Neptune",
    color: "#3b82f6",
    radiusKm: 24622,
    orbitRadiusAU: 30.07,
    eccentricity: 0.0086,
    orbitalPeriodDays: 60182,
    massKg: 1.024e26,
    meanAnomalyAtEpoch: 256.228,
    epoch: 2451545.0,
  },
];

// Julian Date calculation
export const getJulianDate = (date: Date): number => {
  return (date.getTime() / 86400000) + 2440587.5;
};

// Solve Kepler's Equation M = E - e*sin(E) for E
const solveKepler = (M: number, e: number): number => {
  let E = M;
  const tolerance = 1e-6;
  for (let i = 0; i < 100; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < tolerance) break;
  }
  return E;
};

// Get position in AU relative to Sun (0,0)
export const getPlanetPosition = (planet: PlanetData, date: Date): Vector2 => {
  if (planet.orbitRadiusAU === 0) return { x: 0, y: 0 }; // Sun

  const jd = getJulianDate(date);
  const timeSinceEpoch = jd - planet.epoch;
  
  // Mean Anomaly M
  const n = (2 * Math.PI) / planet.orbitalPeriodDays; // Mean motion
  let M = (planet.meanAnomalyAtEpoch * (Math.PI / 180)) + n * timeSinceEpoch;
  
  // Normalize M to 0-2PI
  M = M % (2 * Math.PI);
  if (M < 0) M += 2 * Math.PI;

  // Eccentric Anomaly E
  const E = solveKepler(M, planet.eccentricity);

  // True Anomaly v
  const xOrbit = planet.orbitRadiusAU * (Math.cos(E) - planet.eccentricity);
  const yOrbit = planet.orbitRadiusAU * Math.sqrt(1 - planet.eccentricity ** 2) * Math.sin(E);

  return { x: xOrbit, y: yOrbit };
};

// Simple circular orbit for moons relative to planet
export const getMoonPosition = (moon: MoonData, planetPos: Vector2, date: Date): Vector2 => {
    const jd = getJulianDate(date);
    // Simple circular motion: angle = start + (2pi * time / period)
    const angle = moon.offsetAngle + (2 * Math.PI * (jd / moon.orbitalPeriodDays));
    
    // Convert OrbitRadius from Km to AU
    const rAU = moon.orbitRadiusKm / AU_IN_KM;
    
    return {
        x: planetPos.x + rAU * Math.cos(angle),
        y: planetPos.y + rAU * Math.sin(angle)
    };
};

// Calculate visual gravity distortion using interpolation clamping
// This ensures the grid point never crosses the center of mass
export const calculateDistortion = (
    point: Vector2, 
    bodies: { pos: Vector2, mass: number }[],
    strength: number
): Vector2 => {
  let finalX = point.x;
  let finalY = point.y;
  
  for (const body of bodies) {
    // Lower threshold to allow Earth/Mars to show small distortions if strength is high enough
    // Solar mass is 1.989e30. Earth is ~6e24. 
    // We allow things down to 1e23 (e.g. Mercury/Mars size)
    if (body.mass < 1e23) continue; 
    
    // Normalized Mass (Sun = 1.0)
    const normalizedMass = body.mass / SOLAR_MASS; 
    
    // Vector from Point to Body
    const rx = body.pos.x - point.x;
    const ry = body.pos.y - point.y;
    const distSq = rx*rx + ry*ry;
    // const dist = Math.sqrt(distSq);

    // Prevent div by zero
    if (distSq < 0.0000001) continue;

    // Pull Factor.
    // We boost the effect of smaller masses slightly for visual clarity in the simulation,
    // otherwise only the sun is visible.
    // If it's not the sun (mass < 1e29), we apply a visual multiplier for the grid
    let visualMass = normalizedMass;
    if (body.mass < 1.9e29) {
        visualMass *= 500; // Artificially boost planets gravity WELL just for grid visualization
    }

    let pullFactor = (strength * visualMass * 0.1) / (distSq + 0.001);
    
    // CLAMP: The point cannot move past the object. 
    pullFactor = Math.min(pullFactor, 0.95);

    finalX += rx * pullFactor;
    finalY += ry * pullFactor;
  }
  
  return { x: finalX, y: finalY };
};
