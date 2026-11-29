export type RoadType = 'national' | 'state' | 'local';

export interface MapEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  label: string;
  roadType: RoadType;
  labelOffset?: { dx?: number; dy?: number };
}

export const MAP_EDGES: MapEdge[] = [
  // ── NATIONAL HIGHWAYS (NH 66 & NH 75 — RED) ─────────────────────────────────
  { id: 'nh-kundapura-udupi', from: 'kundapura', to: 'udupi', distanceKm: 35, label: '35 KM', roadType: 'national', labelOffset: { dx: -30 } },
  { id: 'nh-udupi-mangalore', from: 'udupi', to: 'mangalore', distanceKm: 60, label: '60 KM', roadType: 'national', labelOffset: { dx: -30 } },
  { id: 'nh-mangalore-kumbla', from: 'mangalore', to: 'kumbla', distanceKm: 41, label: '41 KM', roadType: 'national', labelOffset: { dx: -30 } },
  { id: 'nh-kumbla-kasaragod', from: 'kumbla', to: 'kasaragod', distanceKm: 12, label: '12 KM', roadType: 'national', labelOffset: { dx: -30 } },

  { id: 'nh-mangalore-mani', from: 'mangalore', to: 'mani', distanceKm: 36, label: '36 KM', roadType: 'national', labelOffset: { dy: -16 } },
  { id: 'nh-mani-uppinangadi', from: 'mani', to: 'uppinangadi', distanceKm: 16, label: '16 KM', roadType: 'national', labelOffset: { dy: 16 } },
  { id: 'nh-uppinangadi-nellyadi', from: 'uppinangadi', to: 'nellyadi', distanceKm: 17, label: '17 KM', roadType: 'national', labelOffset: { dy: -16 } },
  { id: 'nh-nellyadi-gundiya', from: 'nellyadi', to: 'gundiya', distanceKm: 28, label: '28 KM', roadType: 'national', labelOffset: { dy: 16 } },
  { id: 'nh-gundiya-bangalore', from: 'gundiya', to: 'bangalore', distanceKm: 275, label: '275 KM', roadType: 'national', labelOffset: { dy: -16 } },

  // ── STATE HIGHWAYS & MAJOR DISTRICT ROADS (GREEN) ───────────────────────────
  { id: 'sh-kundapura-kolluru', from: 'kundapura', to: 'kolluru', distanceKm: 35, label: '35 KM', roadType: 'state', labelOffset: { dy: 16 } },
  { id: 'sh-uppinangadi-dharmasthala', from: 'uppinangadi', to: 'dharmasthala', distanceKm: 30, label: '30 KM', roadType: 'state', labelOffset: { dx: -26 } },
  { id: 'sh-dharmasthala-nellyadi', from: 'dharmasthala', to: 'nellyadi', distanceKm: 25, label: '25 KM', roadType: 'state', labelOffset: { dx: 26 } },
  { id: 'sh-mani-puttur', from: 'mani', to: 'puttur', distanceKm: 15, label: '15 KM', roadType: 'state', labelOffset: { dx: -22, dy: 6 } },
  { id: 'sh-uppinangadi-puttur', from: 'uppinangadi', to: 'puttur', distanceKm: 13, label: '13 KM', roadType: 'state', labelOffset: { dx: 24, dy: 8 } },
  { id: 'sh-puttur-perla', from: 'puttur', to: 'perla', distanceKm: 30, label: '30 KM', roadType: 'state', labelOffset: { dx: -24, dy: -6 } },
  { id: 'sh-puttur-sullia', from: 'puttur', to: 'sullia', distanceKm: 35, label: '35 KM', roadType: 'state', labelOffset: { dx: 26, dy: -8 } },
  { id: 'sh-gundiya-kukke', from: 'gundiya', to: 'kukke_subhramanya', distanceKm: 22, label: '22 KM', roadType: 'state', labelOffset: { dx: -26, dy: -4 } },
  { id: 'sh-kukke-sullia', from: 'kukke_subhramanya', to: 'sullia', distanceKm: 38, label: '38 KM', roadType: 'state', labelOffset: { dx: -26 } },
  { id: 'sh-bangalore-mysore', from: 'bangalore', to: 'mysore', distanceKm: 140, label: '140 KM', roadType: 'state', labelOffset: { dx: 32 } },
  { id: 'sh-mysore-madikeri', from: 'mysore', to: 'madikeri', distanceKm: 119, label: '119 KM', roadType: 'state', labelOffset: { dx: 30 } },
  { id: 'sh-madikeri-sullia', from: 'madikeri', to: 'sullia', distanceKm: 51, label: '51 KM', roadType: 'state', labelOffset: { dy: -16 } },
  { id: 'sh-sullia-mulleria', from: 'sullia', to: 'mulleria', distanceKm: 34, label: '34 KM', roadType: 'state', labelOffset: { dy: -16 } },
  { id: 'sh-mulleria-bovikanam', from: 'mulleria', to: 'bovikanam', distanceKm: 12, label: '12 KM', roadType: 'state', labelOffset: { dy: -14 } },
  { id: 'sh-bovikanam-cherkala', from: 'bovikanam', to: 'cherkala', distanceKm: 4, label: '4 KM', roadType: 'state', labelOffset: { dy: 16 } },
  { id: 'sh-cherkala-kasaragod', from: 'cherkala', to: 'kasaragod', distanceKm: 8, label: '8 KM', roadType: 'state', labelOffset: { dy: 16 } },
  { id: 'sh-perla-badiadka', from: 'perla', to: 'badiadka', distanceKm: 10, label: '10 KM', roadType: 'state', labelOffset: { dx: -22, dy: -4 } },
  { id: 'sh-badiadka-nellikata', from: 'badiadka', to: 'nellikata', distanceKm: 7, label: '7 KM', roadType: 'state', labelOffset: { dx: -20, dy: -4 } },
  { id: 'sh-nellikata-cherkala', from: 'nellikata', to: 'cherkala', distanceKm: 6, label: '6 KM', roadType: 'state', labelOffset: { dx: 20, dy: 4 } },

  // ── LOCAL KASARAGOD APPROACH ROADS (PURPLE) ─────────────────────────────────
  { id: 'loc-kumbla-pernebus', from: 'kumbla', to: 'perne_bus_stop', distanceKm: 5.6, label: '5.6 KM', roadType: 'local', labelOffset: { dy: 15 } },
  { id: 'loc-pernebus-perne', from: 'perne_bus_stop', to: 'perne', distanceKm: 0.6, label: '600 M', roadType: 'local', labelOffset: { dx: 38 } },
  { id: 'loc-pernebus-seethangoli', from: 'perne_bus_stop', to: 'seethangoli', distanceKm: 1.4, label: '1.4 KM', roadType: 'local', labelOffset: { dy: 15 } },
  { id: 'loc-seethangoli-perla', from: 'seethangoli', to: 'perla', distanceKm: 19, label: '19 KM', roadType: 'local', labelOffset: { dy: -14 } },
  { id: 'loc-seethangoli-badiadka', from: 'seethangoli', to: 'badiadka', distanceKm: 10, label: '10 KM', roadType: 'local', labelOffset: { dy: 15 } },
  { id: 'loc-seethangoli-maipady', from: 'seethangoli', to: 'maipady', distanceKm: 3.5, label: '3.5 KM', roadType: 'local', labelOffset: { dx: -24 } },
  { id: 'loc-maipady-uliyathaduka', from: 'maipady', to: 'uliyathaduka', distanceKm: 3, label: '3 KM', roadType: 'local', labelOffset: { dx: 18, dy: 12 } },
  { id: 'loc-uliyathaduka-kasaragod', from: 'uliyathaduka', to: 'kasaragod', distanceKm: 5.5, label: '5.5 KM', roadType: 'local', labelOffset: { dx: -16, dy: -14 } },
  { id: 'loc-badiadka-mulleria', from: 'badiadka', to: 'mulleria', distanceKm: 12, label: '12 KM', roadType: 'local', labelOffset: { dx: 24, dy: -8 } },
  { id: 'loc-nellikata-mulleria', from: 'nellikata', to: 'mulleria', distanceKm: 13, label: '13 KM', roadType: 'local', labelOffset: { dy: -12 } },
];
