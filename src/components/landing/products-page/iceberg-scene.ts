import {
	AdditiveBlending,
	BackSide,
	BufferGeometry,
	CanvasTexture,
	CatmullRomCurve3,
	DataTexture,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	LinearFilter,
	Mesh,
	PerspectiveCamera,
	PlaneGeometry,
	Points,
	RepeatWrapping,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
	WebGLRenderer,
} from "three";
import {
	type ExperienceLayout,
	ICEBERG,
	keyScrolls,
	locateScroll,
} from "./scene-config";

// The Products page backdrop: a faceted iceberg in open water, seen by a
// camera that descends from the clouds to the tip as the page scrolls. A route
// winds down the ice with a marker at each product. Everything is procedural
// (no models or textures to download) and drawn with small custom shaders.

export type IcebergSceneOptions = {
	/** Heights of the product stops, from `stationHeights()`. */
	heights: number[];
	/** Logo image for each stop, drawn inside its marker on the route. */
	logos: string[];
	/** No ambient motion; the camera follows scroll without easing. */
	reducedMotion: boolean;
	/** Few cores, little memory, or Data Saver: lighter geometry and 30fps. */
	lowEnd: boolean;
	onReady: () => void;
	onContextLost: () => void;
};

export type IcebergScene = {
	setLayout: (layout: ExperienceLayout) => void;
	/** Pause rendering while the scene is scrolled out of view. */
	setActive: (active: boolean) => void;
	dispose: () => void;
};

type Key = {
	scroll: number;
	y: number;
	targetY: number;
	angle: number;
	dist: number;
	pan: number;
	reveal: number;
};

const TAU = Math.PI * 2;
// The iceberg is a little shallower front to back than it is wide.
const FLAT = 0.86;
// How far the route floats off the ice.
const ROUTE_LIFT = 0.32;
// Angle from the camera line to a stop's marker, so it sits near the silhouette
// on the side of its card.
const NODE_SWING = 1.1;
const SUN = new Vector3(-0.45, 0.8, 0.4).normalize();

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) =>
	Math.min(hi, Math.max(lo, v));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

// Where each product logo sits in the sky, as % of the screen in the summit
// view: `narrow` keeps to the band between the intro and the peak, `wide` uses
// the open sky on both sides of the title. Deeper ones are smaller and fainter.
const SKY_SPOTS = [
	{ narrow: [12, 44], wide: [10, 27], scale: 1, depth: 0.35 },
	{ narrow: [30, 53], wide: [27, 36], scale: 0.72, depth: 0.8 },
	{ narrow: [13, 61], wide: [8, 61], scale: 0.86, depth: 0.55 },
	{ narrow: [88, 44], wide: [89, 25], scale: 0.95, depth: 0.4 },
	{ narrow: [70, 53], wide: [80, 37], scale: 0.7, depth: 0.85 },
	{ narrow: [86, 61], wide: [71, 62], scale: 0.88, depth: 0.5 },
] as const;
const SKY_DISTANCE = 110;

// Most pixels a touch screen draws per frame (about a 1080p frame).
const TOUCH_PIXEL_BUDGET = 1.6e6;
// Frame interval while nothing is scrolling on touch screens. The waves and
// clouds drift slowly enough that 30fps looks the same as 60.
const IDLE_GAP = 1000 / 30;

// Cards alternate sides starting on the left; each marker sits on its card's side.
const stopSide = (index: number) => (index % 2 === 0 ? -1 : 1);

// ---- Procedural shape -------------------------------------------------------

function hash3(x: number, y: number, z: number): number {
	let h =
		Math.imul(x, 374761393) ^
		Math.imul(y, 668265263) ^
		Math.imul(z, 1274126177);
	h = Math.imul(h ^ (h >>> 13), 1103515245);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

function noise3(x: number, y: number, z: number): number {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const iz = Math.floor(z);
	const fx = smoothstep(x - ix);
	const fy = smoothstep(y - iy);
	const fz = smoothstep(z - iz);
	const c = (dx: number, dy: number, dz: number) =>
		hash3(ix + dx, iy + dy, iz + dz);
	const bottom = lerp(
		lerp(c(0, 0, 0), c(1, 0, 0), fx),
		lerp(c(0, 1, 0), c(1, 1, 0), fx),
		fy,
	);
	const top = lerp(
		lerp(c(0, 0, 1), c(1, 0, 1), fx),
		lerp(c(0, 1, 1), c(1, 1, 1), fx),
		fy,
	);
	return lerp(bottom, top, fz) * 2 - 1;
}

function fbm(x: number, y: number, z: number): number {
	return (
		noise3(x, y, z) * 0.6 +
		noise3(x * 2.03 + 5.2, y * 2.03, z * 2.03) * 0.28 +
		noise3(x * 4.1, y * 4.1 + 3.1, z * 4.1) * 0.12
	);
}

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s + 0x6d2b79f5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Base radius of the iceberg at a height: a peak above, a deep belly below. */
function profile(y: number): number {
	const { peakY, tipY, waterRadius, bellyRadius, bellyDepth } = ICEBERG;
	if (y >= 0) return waterRadius * (1 - Math.min(1, y / peakY)) ** 1.25;
	const depth = -y;
	if (depth < bellyDepth) {
		return lerp(waterRadius, bellyRadius, smoothstep(depth / bellyDepth));
	}
	const t = Math.min(1, (depth - bellyDepth) / (-tipY - bellyDepth));
	return bellyRadius * (1 - t) ** 0.9;
}

/** The peak leans right and the tip drifts left, like the real thing. */
function axisX(y: number): number {
	return y >= 0
		? 0.55 * (y / ICEBERG.peakY) ** 1.5
		: -0.9 * (y / ICEBERG.tipY) ** 1.6;
}

function surfaceRadius(y: number, angle: number): number {
	const n = fbm(
		Math.cos(angle) * 1.2 + 7.3,
		y * 0.32,
		Math.sin(angle) * 1.2 - 2.1,
	);
	let r = profile(y) * (1 + 0.26 * n);
	// A shoulder below the summit on one side.
	if (y > 0) {
		r +=
			1.25 *
			Math.max(0, Math.cos(angle - 0.9)) ** 2 *
			Math.exp(-(((y - 1.7) / 1.1) ** 2));
	}
	return Math.max(0, r);
}

function surfacePoint(y: number, angle: number, lift = 0): Vector3 {
	const r = surfaceRadius(y, angle) + lift;
	return new Vector3(
		axisX(y) + Math.sin(angle) * r,
		y,
		Math.cos(angle) * r * FLAT,
	);
}

function buildIcebergGeometry(radial: number, rings: number): BufferGeometry {
	const { peakY, tipY } = ICEBERG;
	const step = (peakY - tipY) / rings;
	const rows: Vector3[][] = [];
	for (let j = 0; j <= rings; j++) {
		const ringY = peakY - j * step;
		const row: Vector3[] = [];
		for (let i = 0; i < radial; i++) {
			if (j === 0 || j === rings) {
				row.push(new Vector3(axisX(ringY), ringY, 0));
				continue;
			}
			// Alternate rings are offset half a step and every vertex is nudged,
			// so the facets read as chipped ice rather than a lathe.
			const angle =
				((i + (j % 2) * 0.5) / radial) * TAU +
				(hash3(i, j, 7) - 0.5) * (TAU / radial) * 0.35;
			const y = ringY + (hash3(i, j, 3) - 0.5) * step * 0.55;
			row.push(surfacePoint(y, angle));
		}
		rows.push(row);
	}

	const positions: number[] = [];
	const push = (...vertices: Vector3[]) => {
		for (const v of vertices) positions.push(v.x, v.y, v.z);
	};
	for (let j = 0; j < rings; j++) {
		for (let i = 0; i < radial; i++) {
			const next = (i + 1) % radial;
			const a = rows[j][i];
			const b = rows[j][next];
			const c = rows[j + 1][i];
			const d = rows[j + 1][next];
			if (j === 0) push(a, c, d);
			else if (j === rings - 1) push(a, c, b);
			else push(a, c, d, a, d, b);
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
	// Unshared vertices, so every facet gets its own flat normal.
	geometry.computeVertexNormals();
	return geometry;
}

type Route = {
	geometry: TubeGeometry;
	/** Route progress (0 to 1) at each keyframe: summit, stops, tip. */
	stops: number[];
	/** Marker position of each product stop. */
	nodes: Vector3[];
	length: number;
};

function buildRoute(
	heights: number[],
	orbit: number[],
	tubular: number,
): Route {
	const keys = [
		{ y: ICEBERG.peakY - 0.35, angle: orbit[0] },
		...heights.map((y, i) => ({
			y,
			angle: orbit[i + 1] + stopSide(i) * NODE_SWING,
		})),
		{ y: ICEBERG.tipY + 0.6, angle: orbit[orbit.length - 1] },
	];
	// Dense samples so the path hugs the ice instead of cutting through it.
	// Height eases in and out at each stop, so the route crosses the face as a
	// switchback and runs level past every marker.
	const per = 36;
	const points: Vector3[] = [];
	for (let k = 0; k < keys.length - 1; k++) {
		const from = keys[k];
		const to = keys[k + 1];
		for (let s = 0; s < per; s++) {
			const t = s / per;
			points.push(
				surfacePoint(
					lerp(from.y, to.y, smoothstep(t)),
					lerp(from.angle, to.angle, t),
					ROUTE_LIFT,
				),
			);
		}
	}
	const end = keys[keys.length - 1];
	points.push(surfacePoint(end.y, end.angle, ROUTE_LIFT));

	const curve = new CatmullRomCurve3(points, false, "centripetal");
	const divisions = (points.length - 1) * 4;
	// The tube samples by arc length; match its resolution to the stop lookup.
	curve.arcLengthDivisions = divisions;
	const lengths = curve.getLengths(divisions);
	const total = lengths[divisions];
	return {
		geometry: new TubeGeometry(curve, tubular, 0.032, 6, false),
		stops: keys.map((_, k) => lengths[k * per * 4] / total),
		nodes: heights.map((_, i) => points[(i + 1) * per].clone()),
		length: total,
	};
}

// ---- Shaders ----------------------------------------------------------------

// Colours are written straight to the screen, so they are plain sRGB values in
// the brand blue family (#3a52a6 and #f0f7ff with darker and lighter tints).
const COMMON = /* glsl */ `
vec3 oceanColor(float y) {
	float d = clamp(-y, 0.0, 26.0);
	vec3 c = mix(vec3(0.459, 0.576, 0.851), vec3(0.239, 0.361, 0.710), smoothstep(0.0, 4.0, d));
	c = mix(c, vec3(0.129, 0.227, 0.549), smoothstep(4.0, 10.0, d));
	c = mix(c, vec3(0.059, 0.110, 0.345), smoothstep(10.0, 17.0, d));
	return mix(c, vec3(0.024, 0.043, 0.165), smoothstep(17.0, 26.0, d));
}
vec3 skyColor(float up) {
	return mix(vec3(0.941, 0.969, 1.0), vec3(0.690, 0.784, 0.937), pow(clamp(up, 0.0, 1.0), 0.6));
}
float waveHeight(vec2 p, float t) {
	return 0.11 * sin(dot(p, vec2(0.36, 0.27)) + t * 0.9)
		+ 0.06 * sin(dot(p, vec2(-0.45, 0.77)) + t * 1.4)
		+ 0.03 * sin(dot(p, vec2(0.38, -1.86)) + t * 2.1);
}
`;

const DOME_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vDir = world.xyz - cameraPosition;
	vec4 clip = projectionMatrix * viewMatrix * world;
	gl_Position = vec4(clip.xy, clip.w * 0.99999, clip.w);
}
`;

const DOME_FRAGMENT = /* glsl */ `
${COMMON}
uniform float uCamY;
varying vec3 vDir;
void main() {
	vec3 dir = normalize(vDir);
	// Above the surface: sky overhead, the sea body below the horizon, hazing
	// toward the horizon far away. Below it: the water column around you.
	float far = smoothstep(25.0, 80.0, max(uCamY, 0.0) / max(-dir.y, 0.001));
	vec3 sea = mix(oceanColor(dir.y * 30.0 - 0.6), skyColor(0.02), far);
	vec3 fromAbove = dir.y >= 0.0 ? skyColor(dir.y) : sea;
	vec3 fromBelow = oceanColor(min(uCamY + dir.y * 22.0, 0.0));
	gl_FragColor = vec4(mix(fromBelow, fromAbove, smoothstep(-0.3, 0.3, uCamY)), 1.0);
}
`;

const WORLD_VERTEX = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	vNormal = normalize(mat3(modelMatrix) * normal);
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const ICE_FRAGMENT = /* glsl */ `
${COMMON}
uniform float uTime;
uniform vec3 uSun;
varying vec3 vWorld;
varying vec3 vNormal;

float caustic(vec3 p, float t) {
	vec2 q = p.xz + p.y * 0.35;
	float a = sin(q.x * 1.3 + t * 0.7 + sin(q.y * 0.9 + t * 0.5));
	float b = sin(q.y * 1.5 - t * 0.6 + sin(q.x * 1.1 - t * 0.4));
	return pow(1.0 - abs(a * b), 10.0);
}

void main() {
	vec3 n = normalize(vNormal);
	vec3 toCam = cameraPosition - vWorld;
	float dist = length(toCam);
	vec3 v = toCam / dist;
	float diff = max(dot(n, uSun), 0.0);
	float hemi = n.y * 0.5 + 0.5;
	float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
	float depth = waveHeight(vWorld.xz, uTime) - vWorld.y;
	vec3 col;
	if (depth < 0.0) {
		// Snow above the water: white in the sun, soft blue in shade.
		col = mix(vec3(0.70, 0.77, 0.92), vec3(1.0), clamp(diff * 0.9 + hemi * 0.25, 0.0, 1.0));
		col = mix(col, vec3(0.82, 0.88, 0.98), rim * 0.35);
	} else {
		// Submerged ice: lit from the surface, rippled by caustics, and fading
		// into the water with depth and with distance travelled through it.
		col = mix(vec3(0.12, 0.22, 0.56), vec3(0.62, 0.75, 0.97), clamp(hemi * 0.75 + diff * 0.35, 0.0, 1.0));
		col += caustic(vWorld, uTime) * 0.35 * exp(-depth * 0.18) * clamp(n.y + 0.4, 0.0, 1.0);
		col += rim * vec3(0.55, 0.70, 1.0) * 0.3 * exp(-depth * 0.08);
		float camY = cameraPosition.y;
		float path = camY < 0.0 ? dist : dist * depth / max(depth + camY, 0.001);
		float fog = 1.0 - exp(-(depth * 0.065 + path * 0.025));
		col = mix(col, oceanColor(vWorld.y), clamp(fog, 0.0, 0.86));
	}
	// Foam where the swell laps the ice.
	col = mix(col, vec3(1.0), smoothstep(0.16, 0.0, abs(depth)) * 0.7);
	gl_FragColor = vec4(col, 1.0);
}
`;

const WATER_VERTEX = /* glsl */ `
${COMMON}
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vec2 p = world.xz;
	// Calm the swell far away, where it would only shimmer.
	float fade = smoothstep(80.0, 35.0, length(p));
	vec2 d1 = vec2(0.36, 0.27);
	vec2 d2 = vec2(-0.45, 0.77);
	vec2 d3 = vec2(0.38, -1.86);
	vec2 slope = 0.11 * d1 * cos(dot(p, d1) + uTime * 0.9)
		+ 0.06 * d2 * cos(dot(p, d2) + uTime * 1.4)
		+ 0.03 * d3 * cos(dot(p, d3) + uTime * 2.1);
	world.y += waveHeight(p, uTime) * fade;
	vWorld = world.xyz;
	vNormal = normalize(vec3(-slope.x * fade, 1.0, -slope.y * fade));
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const WATER_FRAGMENT = /* glsl */ `
${COMMON}
uniform float uTime;
uniform vec3 uSun;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
	vec3 n = normalize(vNormal);
	vec3 toCam = cameraPosition - vWorld;
	float dist = length(toCam);
	vec3 v = toCam / dist;
	vec3 col;
	float alpha;
	if (cameraPosition.y >= vWorld.y) {
		// From above: clear blue looking down, sky reflection at grazing angles.
		float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
		col = mix(vec3(0.36, 0.50, 0.82), skyColor(reflect(-v, n).y), 0.2 + 0.8 * fres);
		alpha = mix(0.34, 0.95, fres);
		float spec = pow(max(dot(reflect(-uSun, n), v), 0.0), 140.0);
		col += spec * 0.9;
		alpha = min(1.0, alpha + spec);
		float haze = smoothstep(25.0, 80.0, dist);
		col = mix(col, skyColor(0.02), haze);
		alpha = mix(alpha, 1.0, haze);
	} else {
		// From below: a bright window overhead, darker toward the edges.
		float facing = clamp(dot(-n, v), 0.0, 1.0);
		col = mix(vec3(0.36, 0.50, 0.82), vec3(0.86, 0.92, 1.0), smoothstep(0.55, 0.95, facing));
		col += sin(vWorld.x * 2.1 + uTime * 1.2) * sin(vWorld.z * 1.7 - uTime) * 0.04;
		// Far off it melts into the surrounding water instead of ending in an edge.
		alpha = mix(0.92, 0.7, facing) * (1.0 - smoothstep(14.0, 55.0, dist));
	}
	gl_FragColor = vec4(col, alpha);
}
`;

const ROUTE_VERTEX = /* glsl */ `
varying float vU;
varying float vY;
void main() {
	vU = uv.x;
	vec4 world = modelMatrix * vec4(position, 1.0);
	vY = world.y;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const ROUTE_FRAGMENT = /* glsl */ `
uniform float uReveal;
uniform float uTime;
uniform float uDash;
varying float vU;
varying float vY;
void main() {
	float above = smoothstep(-0.2, 0.2, vY);
	vec3 ink = mix(vec3(0.86, 0.93, 1.0), vec3(0.227, 0.322, 0.651), above);
	// Solid where you have been, marching dashes for the way ahead.
	float done = step(vU, uReveal);
	float dash = step(0.45, fract(vU * uDash - uTime * 0.25));
	float head = exp(-abs(vU - uReveal) * 140.0);
	float alpha = max(done * 0.95, (1.0 - done) * dash * 0.4) + head * 0.5;
	// Stretches far above or below the camera step back.
	alpha *= 1.0 - 0.75 * smoothstep(6.0, 16.0, abs(cameraPosition.y - vY));
	vec3 col = mix(ink, vec3(1.0), head * 0.6 * (1.0 - above));
	gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

const NODE_VERTEX = /* glsl */ `
attribute vec3 aCenter;
attribute vec2 aCell;
attribute float aPassed;
attribute float aActive;
uniform vec2 uResolution;
uniform float uSize;
uniform float uFocus;
varying vec2 vUv;
varying vec2 vCell;
varying float vPassed;
varying float vActive;
varying float vAbove;
varying float vFade;
void main() {
	vec4 world = modelMatrix * vec4(aCenter, 1.0);
	vec4 mv = viewMatrix * world;
	float depth = -mv.z;
	// Nudge toward the camera so the facets never clip the marker.
	mv.xyz += normalize(-mv.xyz) * 0.6;
	vec4 clip = projectionMatrix * mv;
	// Sized in screen pixels so the logo stays legible, shrinking a little
	// beyond the stop in view (the camera focus distance), so a far camera on
	// a tablet still shows full size logos.
	float size = uSize * (1.0 + aActive * 0.15) * clamp(max(uFocus, 16.0) / max(depth, 0.1), 0.55, 1.0);
	clip.xy += position.xy * size * 2.0 / uResolution * clip.w;
	gl_Position = clip;
	vUv = uv;
	vCell = aCell;
	vPassed = aPassed;
	vActive = aActive;
	vAbove = smoothstep(-0.2, 0.2, world.y);
	vFade = 1.0 - 0.75 * smoothstep(6.0, 16.0, abs(cameraPosition.y - world.y));
}
`;

const NODE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform sampler2D uLogos;
uniform vec2 uGrid;
uniform float uLogosReady;
varying vec2 vUv;
varying vec2 vCell;
varying float vPassed;
varying float vActive;
varying float vAbove;
varying float vFade;
void main() {
	vec2 q = (vUv - 0.5) * 2.0;
	float r = length(q);
	vec3 ink = mix(vec3(0.90, 0.95, 1.0), vec3(0.227, 0.322, 0.651), vAbove);
	// White disc carrying the product logo.
	float disc = smoothstep(0.56, 0.53, r);
	vec2 logoUv = clamp(q / 0.84 + 0.5, 0.0, 1.0);
	vec4 logo = texture2D(uLogos, (vCell + logoUv) / uGrid);
	float inside = step(max(abs(q.x), abs(q.y)), 0.42) * uLogosReady;
	vec3 face = mix(vec3(0.996, 0.996, 0.992), logo.rgb, logo.a * inside);
	// Ring around it, and a pulse while its product is in view.
	float ring = smoothstep(0.035, 0.0, abs(r - 0.64));
	float wave = fract(uTime * 0.45);
	float pulse = smoothstep(0.03, 0.0, abs(r - mix(0.68, 0.98, wave))) * (1.0 - wave) * vActive;
	float glow = exp(-r * r * 3.0) * 0.35 * vActive * (1.0 - vAbove * 0.6);
	vec3 col = mix(ink, face, disc);
	float alpha = max(max(disc * mix(0.82, 1.0, max(vPassed, vActive)), ring * 0.9), max(pulse * 0.85, glow));
	gl_FragColor = vec4(col, alpha * vFade);
}
`;

// Product logos drawn far out in the sky as part of it: a deeper shade of the
// sky behind them, fading into the haze near the horizon.
const SKY_LOGO_VERTEX = /* glsl */ `
attribute vec3 aCenter;
attribute vec2 aCell;
attribute float aSize;
attribute float aAlpha;
varying vec2 vUv;
varying vec2 vCell;
varying float vAlpha;
varying float vUp;
void main() {
	vec4 mv = viewMatrix * vec4(aCenter, 1.0);
	mv.xy += position.xy * aSize;
	vec3 dir = normalize(aCenter - cameraPosition);
	vUp = dir.y;
	vAlpha = aAlpha * smoothstep(0.0, 0.1, dir.y);
	vUv = uv;
	vCell = aCell;
	gl_Position = projectionMatrix * mv;
}
`;

const SKY_LOGO_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uLogos;
uniform vec2 uGrid;
uniform float uLogosReady;
varying vec2 vUv;
varying vec2 vCell;
varying float vAlpha;
varying float vUp;
void main() {
	float shape = texture2D(uLogos, (vCell + vUv) / uGrid).a;
	vec3 col = mix(skyColor(vUp), vec3(0.227, 0.322, 0.651), 0.6);
	gl_FragColor = vec4(col, shape * vAlpha * uLogosReady);
}
`;

const CLOUD_VERTEX = /* glsl */ `
attribute vec3 aOffset;
attribute float aSize;
attribute float aShade;
attribute float aSpeed;
attribute float aSeed;
uniform float uTime;
varying vec2 vUv;
varying float vShade;
varying float vSeed;
varying float vFade;
varying float vDist;
void main() {
	vec3 c = aOffset;
	// Drift and wrap far off screen.
	c.x = mod(c.x + uTime * aSpeed + 75.0, 150.0) - 75.0;
	vFade = smoothstep(75.0, 55.0, abs(c.x));
	vec4 mv = viewMatrix * modelMatrix * vec4(c, 1.0);
	mv.xy += position.xy * aSize;
	vUv = uv;
	vShade = aShade;
	vSeed = aSeed;
	vDist = -mv.z;
	gl_Position = projectionMatrix * mv;
}
`;

const CLOUD_FRAGMENT = /* glsl */ `
${COMMON}
varying vec2 vUv;
varying float vShade;
varying float vSeed;
varying float vFade;
varying float vDist;
uniform sampler2D uNoise;
// Value noise from a small tiling texture of random texels. Bending the
// lookup inside each cell gives the same smoothstep blend as hashing four
// corners, from one filtered read instead of four sines.
float noise2(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return texture2D(uNoise, (i + f + 0.5) / 64.0).r;
}
void main() {
	float n = noise2(vUv * 3.0 + vSeed * 17.0) * 0.55
		+ noise2(vUv * 6.5 - vSeed * 9.0) * 0.3
		+ noise2(vUv * 13.0 + vSeed * 3.0) * 0.15;
	// Billowy edge, and a flatter base where the puff sits low in its cloud.
	float edge = length((vUv - 0.5) * vec2(1.0, 1.15)) * 2.0 + (n - 0.5) * 0.5;
	float alpha = smoothstep(0.95, 0.62, edge) * vFade;
	alpha *= smoothstep(0.05, 0.32, vUv.y + vShade * 0.35);
	// Sunlit crowns, soft blue undersides, hazier with distance.
	float light = clamp(vShade * 0.5 + vUv.y * 0.65 + (n - 0.5) * 0.25, 0.0, 1.0);
	vec3 col = mix(vec3(0.76, 0.82, 0.93), vec3(1.0), smoothstep(0.15, 0.85, light));
	col = mix(col, skyColor(0.15), smoothstep(30.0, 95.0, vDist) * 0.55);
	gl_FragColor = vec4(col, alpha);
}
`;

const SHAFT_VERTEX = /* glsl */ `
attribute vec3 aBase;
attribute float aWidth;
attribute float aLength;
attribute float aSeed;
uniform float uTime;
varying vec2 vUv;
varying float vSeed;
void main() {
	// Turn each shaft around its vertical axis to face the camera.
	vec3 toCam = cameraPosition - aBase;
	vec2 facing = normalize(toCam.xz + vec2(0.0001));
	vec3 right = vec3(facing.y, 0.0, -facing.x);
	float down = -position.y;
	vec3 p = aBase
		+ right * position.x * aWidth * (1.0 + down * 0.8)
		+ vec3(down * aLength * 0.22, -down * aLength, 0.0)
		+ right * sin(uTime * 0.25 + aSeed * 6.0) * 0.4 * down;
	vUv = uv;
	vSeed = aSeed;
	gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}
`;

const SHAFT_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uStrength;
varying vec2 vUv;
varying float vSeed;
void main() {
	float across = sin(3.14159 * vUv.x);
	float flicker = 0.55 + 0.45 * sin(uTime * 0.6 + vSeed * 10.0);
	float alpha = pow(vUv.y, 1.6) * across * across * flicker * uStrength;
	gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * alpha, alpha);
}
`;

const PARTICLE_VERTEX = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uPixel;
varying float vAlpha;
void main() {
	vec3 p = position;
	// Marine snow rising slowly and wrapping inside the water column.
	p.y = -23.5 + mod(p.y + 23.5 + uTime * (0.08 + aSeed * 0.1), 23.0);
	p.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.3;
	vAlpha = smoothstep(-23.5, -21.0, p.y) * smoothstep(-0.5, -2.5, p.y);
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	gl_PointSize = aSize * uPixel / max(-mv.z, 0.1);
	gl_Position = projectionMatrix * mv;
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
varying float vAlpha;
void main() {
	float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vAlpha * 0.55;
	gl_FragColor = vec4(vec3(0.85, 0.92, 1.0) * a, a);
}
`;

// ---- Scene ------------------------------------------------------------------

function billboardGeometry(count: number): InstancedBufferGeometry {
	const base = new PlaneGeometry(1, 1);
	const geometry = new InstancedBufferGeometry();
	geometry.index = base.index;
	geometry.setAttribute("position", base.getAttribute("position"));
	geometry.setAttribute("uv", base.getAttribute("uv"));
	geometry.instanceCount = count;
	return geometry;
}

export function createIcebergScene(
	canvas: HTMLCanvasElement,
	options: IcebergSceneOptions,
): IcebergScene {
	const { heights, logos, reducedMotion, lowEnd } = options;
	const coarse = globalThis.matchMedia?.("(pointer: coarse)").matches ?? false;
	const deviceDpr = window.devicePixelRatio || 1;
	const maxDpr = lowEnd ? 1 : coarse ? 1.5 : 1.75;
	const minDpr = 0.75;
	// Lowered by adapt() when frames run slow.
	let dprLimit = maxDpr;
	let dpr = Math.min(deviceDpr, maxDpr);
	// Tablets would draw several million pixels at full density, so touch
	// screens share a fixed pixel budget. Phones stay at their usual density;
	// big screens drop toward 1x and get multisampling to keep edges clean,
	// which tile based mobile GPUs resolve almost for free.
	const budgetDpr = (width: number, height: number) =>
		coarse
			? Math.max(1, Math.sqrt(TOUCH_PIXEL_BUDGET / (width * height)))
			: Number.POSITIVE_INFINITY;
	const screenWidth = window.screen?.width || 0;
	const screenHeight = window.screen?.height || 0;
	const largeTouch =
		coarse &&
		screenWidth * screenHeight > 0 &&
		budgetDpr(screenWidth, screenHeight) < 1.4;

	const renderer = new WebGLRenderer({
		canvas,
		antialias: !lowEnd && (largeTouch || deviceDpr < 2),
		alpha: false,
		stencil: false,
		powerPreference: "default",
	});
	renderer.setPixelRatio(dpr);
	renderer.setClearColor(0xf0f7ff, 1);

	const scene = new Scene();
	const camera = new PerspectiveCamera(40, 1, 0.1, 400);
	const disposables: { dispose: () => void }[] = [];
	const track = <T extends { dispose: () => void }>(item: T) => {
		disposables.push(item);
		return item;
	};

	// Camera orbit at each keyframe (summit, stops, tip), turning slowly around
	// the ice on the way down. Reduced motion keeps one steady angle.
	const orbit = [-0.3, ...heights.map((_, i) => -0.2 + i * 0.17), 0.8].map(
		(angle) => (reducedMotion ? 0.15 : angle),
	);

	// Sky and water column.
	const domeMaterial = track(
		new ShaderMaterial({
			vertexShader: DOME_VERTEX,
			fragmentShader: DOME_FRAGMENT,
			uniforms: { uCamY: { value: 0 } },
			side: BackSide,
			depthWrite: false,
		}),
	);
	const dome = new Mesh(track(new SphereGeometry(1, 32, 16)), domeMaterial);
	dome.scale.setScalar(150);
	// Drawn after the ice at the far plane, so pixels the iceberg already
	// covers fail the depth test and skip the sky shader.
	dome.renderOrder = 10;
	dome.frustumCulled = false;
	scene.add(dome);

	// Everything that bobs with the ice.
	const berg = new Group();
	scene.add(berg);

	const iceMaterial = track(
		new ShaderMaterial({
			vertexShader: WORLD_VERTEX,
			fragmentShader: ICE_FRAGMENT,
			uniforms: { uTime: { value: 0 }, uSun: { value: SUN } },
		}),
	);
	berg.add(
		new Mesh(
			track(
				lowEnd ? buildIcebergGeometry(22, 44) : buildIcebergGeometry(30, 60),
			),
			iceMaterial,
		),
	);

	const route = buildRoute(heights, orbit, lowEnd ? 480 : 900);
	track(route.geometry);
	const routeMaterial = track(
		new ShaderMaterial({
			vertexShader: ROUTE_VERTEX,
			fragmentShader: ROUTE_FRAGMENT,
			uniforms: {
				uReveal: { value: 0 },
				uTime: { value: 0 },
				uDash: { value: route.length / 0.55 },
			},
			transparent: true,
			depthWrite: false,
		}),
	);
	berg.add(new Mesh(route.geometry, routeMaterial));

	// Product logos packed into one small texture, a cell per marker.
	const logoCell = 128;
	const gridCols = 4;
	const gridRows = Math.max(1, Math.ceil(route.nodes.length / gridCols));
	const logoCanvas = document.createElement("canvas");
	logoCanvas.width = gridCols * logoCell;
	logoCanvas.height = gridRows * logoCell;
	const logoTexture = track(new CanvasTexture(logoCanvas));

	const nodeGeometry = track(billboardGeometry(route.nodes.length));
	nodeGeometry.setAttribute(
		"aCenter",
		new InstancedBufferAttribute(
			new Float32Array(route.nodes.flatMap((n) => [n.x, n.y, n.z])),
			3,
		),
	);
	// Texture rows run bottom up, canvas rows top down.
	nodeGeometry.setAttribute(
		"aCell",
		new InstancedBufferAttribute(
			new Float32Array(
				route.nodes.flatMap((_, i) => [
					i % gridCols,
					gridRows - 1 - Math.floor(i / gridCols),
				]),
			),
			2,
		),
	);
	const passedAttr = new InstancedBufferAttribute(
		new Float32Array(route.nodes.length),
		1,
	);
	const activeAttr = new InstancedBufferAttribute(
		new Float32Array(route.nodes.length),
		1,
	);
	nodeGeometry.setAttribute("aPassed", passedAttr);
	nodeGeometry.setAttribute("aActive", activeAttr);
	const nodeMaterial = track(
		new ShaderMaterial({
			vertexShader: NODE_VERTEX,
			fragmentShader: NODE_FRAGMENT,
			uniforms: {
				uTime: { value: 0 },
				uLogos: { value: logoTexture },
				uGrid: { value: new Vector2(gridCols, gridRows) },
				uLogosReady: { value: 0 },
				uResolution: { value: new Vector2(1, 1) },
				uSize: { value: 76 },
				uFocus: { value: 16 },
			},
			transparent: true,
			depthWrite: false,
		}),
	);
	const nodes = new Mesh(nodeGeometry, nodeMaterial);
	nodes.frustumCulled = false;
	nodes.renderOrder = 2;
	berg.add(nodes);

	// The same logos, far out in the sky. Placed from the summit view in
	// buildKeys, so they frame the title on any screen.
	const skyCount = route.nodes.length;
	const skyCenter = new InstancedBufferAttribute(
		new Float32Array(skyCount * 3),
		3,
	);
	const skySize = new InstancedBufferAttribute(new Float32Array(skyCount), 1);
	const skyGeometry = track(billboardGeometry(skyCount));
	skyGeometry.setAttribute("aCenter", skyCenter);
	skyGeometry.setAttribute("aSize", skySize);
	skyGeometry.setAttribute("aCell", nodeGeometry.getAttribute("aCell"));
	skyGeometry.setAttribute(
		"aAlpha",
		new InstancedBufferAttribute(
			new Float32Array(
				Array.from(
					{ length: skyCount },
					(_, i) => 0.3 - SKY_SPOTS[i % SKY_SPOTS.length].depth * 0.14,
				),
			),
			1,
		),
	);
	const skyMaterial = track(
		new ShaderMaterial({
			vertexShader: SKY_LOGO_VERTEX,
			fragmentShader: SKY_LOGO_FRAGMENT,
			uniforms: {
				uLogos: { value: logoTexture },
				uGrid: { value: new Vector2(gridCols, gridRows) },
				uLogosReady: { value: 0 },
			},
			transparent: true,
			depthWrite: false,
		}),
	);
	const skyLogos = new Mesh(skyGeometry, skyMaterial);
	skyLogos.frustumCulled = false;
	// Behind the clouds, so they drift across in front.
	skyLogos.renderOrder = -1;
	scene.add(skyLogos);

	const loadLogo = (src: string) => {
		const image = new Image();
		image.decoding = "async";
		image.src = src;
		return image.decode().then(
			() => image,
			() => null,
		);
	};
	Promise.all(logos.slice(0, route.nodes.length).map(loadLogo)).then(
		(images) => {
			const context = logoCanvas.getContext("2d");
			if (disposed || !context) return;
			images.forEach((image, i) => {
				if (!image?.naturalWidth) return;
				// Fit inside the cell with a margin so mipmaps never bleed.
				const box = logoCell * 0.84;
				const scale = Math.min(
					box / image.naturalWidth,
					box / image.naturalHeight,
				);
				const w = image.naturalWidth * scale;
				const h = image.naturalHeight * scale;
				const x = (i % gridCols) * logoCell + (logoCell - w) / 2;
				const y = Math.floor(i / gridCols) * logoCell + (logoCell - h) / 2;
				context.drawImage(image, x, y, w, h);
			});
			logoTexture.needsUpdate = true;
			nodeMaterial.uniforms.uLogosReady.value = 1;
			skyMaterial.uniforms.uLogosReady.value = 1;
			requestDraw();
		},
	);

	// Sea surface.
	const waterSegments = lowEnd ? 48 : 96;
	const waterGeometry = track(
		new PlaneGeometry(170, 170, waterSegments, waterSegments),
	);
	waterGeometry.rotateX(-Math.PI / 2);
	const waterMaterial = track(
		new ShaderMaterial({
			vertexShader: WATER_VERTEX,
			fragmentShader: WATER_FRAGMENT,
			uniforms: { uTime: { value: 0 }, uSun: { value: SUN } },
			transparent: true,
			depthWrite: false,
			side: DoubleSide,
		}),
	);
	const water = new Mesh(waterGeometry, waterMaterial);
	water.renderOrder = 1;
	scene.add(water);

	// Clouds: clusters of soft puffs with flat bases, drifting slowly.
	const random = seeded(7);
	const clusters = lowEnd ? 7 : 12;
	const puffs = lowEnd ? 6 : 9;
	const cloudCount = clusters * puffs;
	const cloudOffset = new Float32Array(cloudCount * 3);
	const cloudSize = new Float32Array(cloudCount);
	const cloudShade = new Float32Array(cloudCount);
	const cloudSpeed = new Float32Array(cloudCount);
	const cloudSeed = new Float32Array(cloudCount);
	for (let c = 0; c < clusters; c++) {
		const near = c < 2;
		const cx = lerp(-70, 70, (c + random() * 0.8) / clusters);
		const cy = near ? lerp(14, 18, random()) : lerp(8.5, 16, random());
		const cz = near ? lerp(-6, 4, random()) : lerp(-62, -16, random());
		const scale = near ? lerp(1.4, 2, random()) : lerp(2.2, 4.2, random());
		const speed = lerp(0.18, 0.45, random());
		for (let p = 0; p < puffs; p++) {
			const i = c * puffs + p;
			const spread = random() * 2 - 1;
			const lift = random() * random() * (1 - Math.abs(spread) * 0.6);
			cloudOffset[i * 3] = cx + spread * 2.3 * scale;
			cloudOffset[i * 3 + 1] = cy + lift * 1.3 * scale;
			cloudOffset[i * 3 + 2] = cz + (random() - 0.5) * 1.2 * scale;
			cloudSize[i] =
				scale * (1.5 - Math.abs(spread) * 0.6) * lerp(0.8, 1.2, random());
			cloudShade[i] = lift;
			cloudSpeed[i] = speed;
			cloudSeed[i] = random();
		}
	}
	const cloudGeometry = track(billboardGeometry(cloudCount));
	cloudGeometry.setAttribute(
		"aOffset",
		new InstancedBufferAttribute(cloudOffset, 3),
	);
	cloudGeometry.setAttribute(
		"aSize",
		new InstancedBufferAttribute(cloudSize, 1),
	);
	cloudGeometry.setAttribute(
		"aShade",
		new InstancedBufferAttribute(cloudShade, 1),
	);
	cloudGeometry.setAttribute(
		"aSpeed",
		new InstancedBufferAttribute(cloudSpeed, 1),
	);
	cloudGeometry.setAttribute(
		"aSeed",
		new InstancedBufferAttribute(cloudSeed, 1),
	);
	// Own seed, so the shafts and particles placed after this keep their spots.
	const noiseRandom = seeded(11);
	const noiseData = new Uint8Array(64 * 64 * 4);
	for (let i = 0; i < noiseData.length; i++) {
		noiseData[i] = Math.floor(noiseRandom() * 256);
	}
	const noiseTexture = track(new DataTexture(noiseData, 64, 64));
	noiseTexture.wrapS = RepeatWrapping;
	noiseTexture.wrapT = RepeatWrapping;
	noiseTexture.magFilter = LinearFilter;
	noiseTexture.minFilter = LinearFilter;
	noiseTexture.needsUpdate = true;
	const cloudMaterial = track(
		new ShaderMaterial({
			vertexShader: CLOUD_VERTEX,
			fragmentShader: CLOUD_FRAGMENT,
			uniforms: { uTime: { value: 0 }, uNoise: { value: noiseTexture } },
			transparent: true,
			depthWrite: false,
		}),
	);
	const clouds = new Mesh(cloudGeometry, cloudMaterial);
	clouds.frustumCulled = false;
	scene.add(clouds);

	// Light shafts falling from the surface.
	const shaftCount = lowEnd ? 3 : 6;
	const shaftBase = new Float32Array(shaftCount * 3);
	const shaftWidth = new Float32Array(shaftCount);
	const shaftLength = new Float32Array(shaftCount);
	const shaftSeed = new Float32Array(shaftCount);
	for (let i = 0; i < shaftCount; i++) {
		const side = i % 2 === 0 ? -1 : 1;
		shaftBase[i * 3] = side * lerp(4, 14, random());
		shaftBase[i * 3 + 1] = -0.15;
		shaftBase[i * 3 + 2] = lerp(-14, 9, random());
		shaftWidth[i] = lerp(1.2, 2.8, random());
		shaftLength[i] = lerp(9, 15, random());
		shaftSeed[i] = random();
	}
	const shaftPlane = new PlaneGeometry(1, 1);
	shaftPlane.translate(0, -0.5, 0);
	const shaftGeometry = track(new InstancedBufferGeometry());
	shaftGeometry.index = shaftPlane.index;
	shaftGeometry.setAttribute("position", shaftPlane.getAttribute("position"));
	shaftGeometry.setAttribute("uv", shaftPlane.getAttribute("uv"));
	shaftGeometry.instanceCount = shaftCount;
	shaftGeometry.setAttribute(
		"aBase",
		new InstancedBufferAttribute(shaftBase, 3),
	);
	shaftGeometry.setAttribute(
		"aWidth",
		new InstancedBufferAttribute(shaftWidth, 1),
	);
	shaftGeometry.setAttribute(
		"aLength",
		new InstancedBufferAttribute(shaftLength, 1),
	);
	shaftGeometry.setAttribute(
		"aSeed",
		new InstancedBufferAttribute(shaftSeed, 1),
	);
	const shaftMaterial = track(
		new ShaderMaterial({
			vertexShader: SHAFT_VERTEX,
			fragmentShader: SHAFT_FRAGMENT,
			uniforms: { uTime: { value: 0 }, uStrength: { value: 0.16 } },
			transparent: true,
			depthWrite: false,
			blending: AdditiveBlending,
			side: DoubleSide,
		}),
	);
	const shafts = new Mesh(shaftGeometry, shaftMaterial);
	shafts.frustumCulled = false;
	scene.add(shafts);

	// Drifting particles in the water column.
	const particleCount = lowEnd ? 110 : 260;
	const particlePositions = new Float32Array(particleCount * 3);
	const particleSeed = new Float32Array(particleCount);
	const particleSize = new Float32Array(particleCount);
	for (let i = 0; i < particleCount; i++) {
		particlePositions[i * 3] = lerp(-18, 18, random());
		particlePositions[i * 3 + 1] = lerp(-23.5, -0.5, random());
		particlePositions[i * 3 + 2] = lerp(-16, 22, random());
		particleSeed[i] = random();
		particleSize[i] = lerp(0.03, 0.08, random());
	}
	const particleGeometry = track(new BufferGeometry());
	particleGeometry.setAttribute(
		"position",
		new Float32BufferAttribute(particlePositions, 3),
	);
	particleGeometry.setAttribute(
		"aSeed",
		new Float32BufferAttribute(particleSeed, 1),
	);
	particleGeometry.setAttribute(
		"aSize",
		new Float32BufferAttribute(particleSize, 1),
	);
	const particleMaterial = track(
		new ShaderMaterial({
			vertexShader: PARTICLE_VERTEX,
			fragmentShader: PARTICLE_FRAGMENT,
			uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
			transparent: true,
			depthWrite: false,
			blending: AdditiveBlending,
		}),
	);
	const particles = new Points(particleGeometry, particleMaterial);
	particles.frustumCulled = false;
	scene.add(particles);

	// ---- Camera path ----------------------------------------------------------

	let keys: Key[] = [];
	let scrolls: number[] = [0];
	let lastLayout: ExperienceLayout | null = null;
	const pose = { position: new Vector3(), target: new Vector3() };
	const probe = new PerspectiveCamera();

	function cameraPose(key: Key, pan: number, lift = 0) {
		const sx = Math.sin(key.angle);
		const cz = Math.cos(key.angle);
		const ax = axisX(key.targetY);
		pose.target.set(ax + cz * pan, key.targetY + lift, -sx * pan);
		pose.position.set(
			ax + sx * key.dist + cz * pan,
			key.y + lift,
			cz * key.dist - sx * pan,
		);
	}

	// Sideways shift that puts a marker at a given spot on screen, beside its card.
	function solvePan(
		key: Key,
		node: Vector3,
		nodeX: number,
		tanV: number,
		aspect: number,
	) {
		cameraPose(key, 0);
		probe.position.copy(pose.position);
		probe.lookAt(pose.target);
		probe.updateMatrixWorld();
		const local = node.clone().applyMatrix4(probe.matrixWorldInverse);
		const halfWidth = -local.z * tanV * aspect;
		return clamp(
			local.x - (nodeX * 2 - 1) * halfWidth,
			-halfWidth * 0.8,
			halfWidth * 0.8,
		);
	}

	// Casts each sky spot out from the summit view to a fixed point far away,
	// sized to read at a comfortable size there. After that they stay put in
	// the world, so they move only as the sky does.
	function placeSkyLogos(
		hero: Key,
		narrow: boolean,
		cssHeight: number,
		tanV: number,
	) {
		cameraPose(hero, 0);
		probe.fov = camera.fov;
		probe.aspect = camera.aspect;
		probe.updateProjectionMatrix();
		probe.position.copy(pose.position);
		probe.lookAt(pose.target);
		probe.updateMatrixWorld();
		const ray = new Vector3();
		for (let i = 0; i < skyCount; i++) {
			const spot = SKY_SPOTS[i % SKY_SPOTS.length];
			const [x, y] = narrow ? spot.narrow : spot.wide;
			ray.set(x / 50 - 1, 1 - y / 50, 0.5).unproject(probe);
			ray.sub(probe.position).normalize().multiplyScalar(SKY_DISTANCE);
			ray.add(probe.position);
			skyCenter.setXYZ(i, ray.x, ray.y, ray.z);
			const pixels = (narrow ? 58 : 94) * spot.scale;
			skySize.setX(i, (pixels / (cssHeight / 2)) * SKY_DISTANCE * tanV);
		}
		skyCenter.needsUpdate = true;
		skySize.needsUpdate = true;
	}

	function buildKeys(layout: ExperienceLayout) {
		const width = canvas.clientWidth || layout.width;
		const height = canvas.clientHeight || layout.height;
		const aspect = width / Math.max(1, height);
		const portrait = aspect < 1;
		camera.fov = portrait ? 50 : 40;
		camera.aspect = aspect;
		camera.updateProjectionMatrix();
		const tanV = Math.tan((camera.fov * Math.PI) / 360);
		scrolls = keyScrolls(layout);

		// Summit: seen from just above the water, tilted up so the peak rises
		// into the sky below the page title, with the sea along the bottom. Only
		// the tip shows above the surface, like the saying.
		const heroCamY = 2.4;
		const peakTop = portrait ? 0.58 : 0.55;
		const waterline = portrait ? 0.92 : 0.95;
		const pitchFor = (dist: number) =>
			Math.atan((ICEBERG.peakY - heroCamY) / dist) -
			Math.atan((0.5 - peakTop) * 2 * tanV);
		// Walk back until the near waterline rises to its spot on screen, and
		// keep the whole berg inside the width on narrow screens.
		let heroDist = 14;
		while (heroDist < 60) {
			const below = Math.atan(heroCamY / (heroDist - ICEBERG.waterRadius));
			const spot = 0.5 + Math.tan(below + pitchFor(heroDist)) / (2 * tanV);
			if (spot <= waterline) break;
			heroDist += 0.25;
		}
		heroDist = Math.max(
			heroDist,
			portrait ? 10.5 / (0.9 * 2 * tanV * aspect) : 0,
		);
		const pitch = pitchFor(heroDist);
		const next: Key[] = [
			{
				scroll: scrolls[0],
				y: heroCamY,
				targetY: heroCamY + Math.tan(pitch) * heroDist,
				angle: orbit[0],
				dist: heroDist,
				pan: 0,
				reveal: 0,
			},
		];
		placeSkyLogos(next[0], width < 768, height, tanV);

		heights.forEach((y, i) => {
			const nodeX = layout.stations[i]?.nodeX ?? null;
			// Side by side cards leave a narrow lane, a little wider on portrait
			// tablets; stacked cards sit on top of the berg.
			const share = nodeX === null ? 0.4 : aspect < 1 ? 0.2 : 0.15;
			const frameRadius = clamp(profile(y), 3.4, 5.6);
			const key: Key = {
				scroll: scrolls[i + 1] ?? scrolls[scrolls.length - 1],
				y: y + 0.9,
				targetY: y,
				angle: orbit[i + 1],
				dist: clamp(frameRadius / (2 * share * tanV * aspect), 10, 36),
				pan: 0,
				reveal: route.stops[i + 1],
			};
			if (nodeX !== null) {
				key.pan = solvePan(key, route.nodes[i], nodeX, tanV, aspect);
			}
			next.push(key);
		});

		// Below the tip, looking up at it, with the tip clear of the navbar and
		// above the closing text.
		const outroCamY = ICEBERG.tipY - 4.5;
		const outroDist = portrait ? 22 : 17;
		const outroPitch =
			Math.atan((ICEBERG.tipY - outroCamY) / outroDist) -
			Math.atan((0.5 - 0.24) * 2 * tanV);
		next.push({
			scroll: scrolls[scrolls.length - 1],
			y: outroCamY,
			targetY: outroCamY + Math.tan(outroPitch) * outroDist,
			angle: orbit[orbit.length - 1],
			dist: outroDist,
			pan: 0,
			reveal: 1,
		});
		keys = next;
	}

	// ---- Frame loop -------------------------------------------------------------

	const state: Key = {
		scroll: 0,
		y: 0,
		targetY: 0,
		angle: 0,
		dist: 20,
		pan: 0,
		reveal: 0,
	};
	const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
	let smoothScroll = window.scrollY;
	// Ambient motion is frozen under reduced motion; this still gives the waves shape.
	let time = 4;
	let frame = 0;
	let lastDraw = 0;
	let running = false;
	let active = true;
	let ready = false;
	let disposed = false;
	let frameGap = lowEnd ? 1000 / 30 : 1000 / 60;
	let slowFrames = 0;
	// Measured frame interval relative to the one aimed for.
	let averageLag = 1;
	// Last time the page scrolled or the camera was still catching up.
	let lastActivity = 0;
	let seenScroll = window.scrollY;

	function update(dt: number) {
		const target = window.scrollY;
		smoothScroll = reducedMotion
			? target
			: lerp(smoothScroll, target, 1 - Math.exp(-dt * 9));
		if (Math.abs(target - smoothScroll) < 0.1) smoothScroll = target;

		if (keys.length > 1) {
			const { index, t } = locateScroll(scrolls, smoothScroll);
			const a = keys[index];
			const b = keys[index + 1] ?? a;
			state.y = lerp(a.y, b.y, t);
			state.targetY = lerp(a.targetY, b.targetY, t);
			state.angle = lerp(a.angle, b.angle, t);
			state.dist = lerp(a.dist, b.dist, t);
			state.pan = lerp(a.pan, b.pan, t);
			state.reveal = lerp(a.reveal, b.reveal, t);
		}

		pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-dt * 3));
		pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-dt * 3));
		cameraPose(state, state.pan + pointer.x * 0.35, pointer.y * 0.18);
		camera.position.copy(pose.position);
		camera.lookAt(pose.target);
		dome.position.copy(camera.position);

		const camY = camera.position.y;
		clouds.visible = camY > -2;
		skyLogos.visible = camY > -2;
		shafts.visible = camY < 4;
		particles.visible = camY < 4;

		if (!reducedMotion) {
			berg.position.y = Math.sin(time * 0.42) * 0.07;
			berg.rotation.y = Math.sin(time * 0.11) * 0.015;
			berg.rotation.z = Math.sin(time * 0.27) * 0.006;
		}

		// Markers fill once reached and pulse while their product is in view.
		const stops = route.stops;
		for (let i = 0; i < route.nodes.length; i++) {
			const at = stops[i + 1];
			passedAttr.setX(i, clamp((state.reveal - at + 0.01) / 0.01, 0, 1));
			activeAttr.setX(i, 1 - clamp(Math.abs(state.reveal - at) / 0.04, 0, 1));
		}
		passedAttr.needsUpdate = true;
		activeAttr.needsUpdate = true;

		domeMaterial.uniforms.uCamY.value = camY;
		iceMaterial.uniforms.uTime.value = time;
		waterMaterial.uniforms.uTime.value = time;
		routeMaterial.uniforms.uTime.value = time;
		routeMaterial.uniforms.uReveal.value = state.reveal;
		nodeMaterial.uniforms.uTime.value = time;
		nodeMaterial.uniforms.uFocus.value = state.dist;
		cloudMaterial.uniforms.uTime.value = time;
		shaftMaterial.uniforms.uTime.value = time;
		particleMaterial.uniforms.uTime.value = time;
	}

	function draw(dt: number) {
		update(dt);
		renderer.render(scene, camera);
		if (!ready) {
			ready = true;
			options.onReady();
		}
	}

	// Drop resolution, then frame rate, if the device can't keep up.
	function adapt(gap: number, aim: number) {
		averageLag = lerp(averageLag, gap / aim, 0.05);
		if (averageLag > 1.45) slowFrames++;
		else slowFrames = Math.max(0, slowFrames - 2);
		if (slowFrames < 90) return;
		slowFrames = 0;
		if (dpr > minDpr) {
			dprLimit = Math.max(minDpr, dpr - 0.25);
			resize();
		} else if (frameGap < 1000 / 30) {
			frameGap = 1000 / 30;
		}
		averageLag = 1;
	}

	function loop(now: number) {
		frame = requestAnimationFrame(loop);
		const scrollY = window.scrollY;
		if (scrollY !== seenScroll || Math.abs(scrollY - smoothScroll) > 0.5) {
			seenScroll = scrollY;
			lastActivity = now;
		}
		// Touch screens ease to 30fps while the view is still.
		const aim =
			coarse && now - lastActivity > 600
				? Math.max(frameGap, IDLE_GAP)
				: frameGap;
		const gap = now - lastDraw;
		if (gap < aim - 1) return;
		lastDraw = now;
		const dt = Math.min(gap, 100) / 1000;
		time += dt;
		draw(dt);
		adapt(gap, aim);
	}

	function start() {
		if (running || disposed || reducedMotion || !active) return;
		if (document.visibilityState === "hidden") return;
		running = true;
		lastDraw = performance.now();
		frame = requestAnimationFrame(loop);
	}

	function stop() {
		running = false;
		cancelAnimationFrame(frame);
	}

	// Reduced motion: no loop, one frame per scroll or resize.
	let pending = 0;
	function requestDraw() {
		if (!reducedMotion || pending || disposed || !active) return;
		pending = requestAnimationFrame(() => {
			pending = 0;
			draw(0);
		});
	}

	let bufferWidth = 0;
	let bufferHeight = 0;
	let bufferDpr = 0;

	// Resizes the drawing buffer only when its size or density really changed.
	// Touching it at all clears and reallocates it, which phones would
	// otherwise do every time the address bar slides in or out.
	function applySize() {
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (!width || !height) return false;
		dpr = Math.min(deviceDpr, dprLimit, budgetDpr(width, height));
		if (width === bufferWidth && height === bufferHeight && dpr === bufferDpr) {
			return false;
		}
		bufferWidth = width;
		bufferHeight = height;
		bufferDpr = dpr;
		renderer.setPixelRatio(dpr);
		renderer.setSize(width, height, false);
		nodeMaterial.uniforms.uResolution.value.set(width * dpr, height * dpr);
		nodeMaterial.uniforms.uSize.value = (coarse ? 64 : 76) * dpr;
		return true;
	}

	// Particle size depends on the field of view, which buildKeys sets.
	function updatePointScale() {
		particleMaterial.uniforms.uPixel.value =
			(bufferHeight * dpr * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
	}

	function resize() {
		if (!applySize()) return;
		if (lastLayout) buildKeys(lastLayout);
		updatePointScale();
		requestDraw();
	}

	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(canvas);

	const onPointerMove = (event: PointerEvent) => {
		pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
		pointer.ty = -((event.clientY / window.innerHeight) * 2 - 1);
	};
	const finePointer =
		!reducedMotion &&
		(globalThis.matchMedia?.("(pointer: fine)").matches ?? false);
	if (finePointer) {
		window.addEventListener("pointermove", onPointerMove, { passive: true });
	}

	const onScroll = () => requestDraw();
	if (reducedMotion) {
		window.addEventListener("scroll", onScroll, { passive: true });
	}

	const onVisibility = () => {
		if (document.visibilityState === "hidden") stop();
		else start();
	};
	document.addEventListener("visibilitychange", onVisibility);

	const onContextLost = (event: Event) => {
		event.preventDefault();
		stop();
		options.onContextLost();
	};
	canvas.addEventListener("webglcontextlost", onContextLost);

	return {
		setLayout(layout) {
			lastLayout = layout;
			applySize();
			buildKeys(layout);
			updatePointScale();
			if (reducedMotion) requestDraw();
			else start();
		},
		setActive(next) {
			active = next;
			if (next) {
				start();
				requestDraw();
			} else {
				stop();
			}
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			stop();
			cancelAnimationFrame(pending);
			resizeObserver.disconnect();
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("scroll", onScroll);
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onContextLost);
			for (const item of disposables) item.dispose();
			shaftPlane.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		},
	};
}
