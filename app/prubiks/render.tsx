import { useEffect, useRef, useState, type JSX } from "react";

import * as T from "./3d";
import { Move, RubiksCube, Side, type Turn, Twist } from "./cube";
import { type Color, colorToHex } from "./util";

interface Animation{
	elapsed: number;
	duration: number;
	update: () => boolean;
	start: () => boolean;
	end: () => boolean;
}


const COLORS = {
	BLUE: {r: 0, g: 0, b: 1},
	GREEN: {r: 0, g: 1, b: 0},
	ORANGE: {r: 1, g: 0.5, b: 0},
	RED: {r: 1, g: 0, b: 0},
	WHITE: {r: 1, g: 1, b: 1},
	YELLOW: {r: 1, g: 1, b: 0},
};
const SIDE_COLORS: {[key in Side]: string} = {
	[Side.UP]:    colorToHex(COLORS.WHITE),
	[Side.DOWN]:  colorToHex(COLORS.YELLOW),
	[Side.FRONT]: colorToHex(COLORS.GREEN),
	[Side.BACK]:  colorToHex(COLORS.BLUE),
	[Side.LEFT]:  colorToHex(COLORS.ORANGE),
	[Side.RIGHT]: colorToHex(COLORS.RED),
};

const CENTERS = [
	[Side.UP   ], // 0
	[Side.DOWN ], // 1
	[Side.FRONT], // 2
	[Side.BACK ], // 3
	[Side.LEFT ], // 4
	[Side.RIGHT], // 5
];
const EDGES = [
	[Side.UP,    Side.FRONT], //  0
	[Side.UP,    Side.BACK ], //  1
	[Side.UP,    Side.LEFT ], //  2
	[Side.UP,    Side.RIGHT], //  3
	[Side.DOWN,  Side.FRONT], //  4
	[Side.DOWN,  Side.BACK ], //  5
	[Side.DOWN,  Side.LEFT ], //  6
	[Side.DOWN,  Side.RIGHT], //  7
	[Side.FRONT, Side.LEFT ], //  8
	[Side.FRONT, Side.RIGHT], //  9
	[Side.BACK,  Side.LEFT ], // 10
	[Side.BACK,  Side.RIGHT], // 11
];
const CORNERS = [
	[Side.UP,   Side.FRONT, Side.LEFT ], // 0
	[Side.UP,   Side.RIGHT, Side.FRONT], // 1
	[Side.UP,   Side.LEFT,  Side.BACK ], // 2
	[Side.UP,   Side.BACK,  Side.RIGHT], // 3
	[Side.DOWN, Side.LEFT,  Side.FRONT], // 4
	[Side.DOWN, Side.FRONT, Side.RIGHT], // 5
	[Side.DOWN, Side.BACK,  Side.LEFT ], // 6
	[Side.DOWN, Side.RIGHT, Side.BACK ], // 7
];

enum Cubie{
	Center,
	Edge,
	Corner,
}
const CUBIES: [Cubie, number][] = [
	// top layer
	[Cubie.Corner, 2], [Cubie.Edge,   1], [Cubie.Corner, 3],
	[Cubie.Edge,   2], [Cubie.Center, 0], [Cubie.Edge,   3],
	[Cubie.Corner, 0], [Cubie.Edge,   0], [Cubie.Corner, 1],

	// middle layer
	[Cubie.Edge,  10], [Cubie.Center, 3], [Cubie.Edge,  11],
	[Cubie.Center, 4],                    [Cubie.Center, 5],
	[Cubie.Edge,   8], [Cubie.Center, 2], [Cubie.Edge,   9],

	// bottom layer
	[Cubie.Corner, 6], [Cubie.Edge,   5], [Cubie.Corner, 7],
	[Cubie.Edge,   6], [Cubie.Center, 1], [Cubie.Edge,   7],
	[Cubie.Corner, 4], [Cubie.Edge,   4], [Cubie.Corner, 5],
];

function cubieMapping(cube: RubiksCube): Map<Side, Side>[]{
	return CUBIES.map((_, idx) => {
		const [cType, cidx] = CUBIES[idx];
		const S = [CENTERS, EDGES, CORNERS][cType][cidx];

		let C: Side[];
		switch(cType){
			case Cubie.Center:{
				C = CENTERS[cube.centers[cidx]];

				break;
			}
			case Cubie.Edge:{
				C = shift(EDGES[cube.edgePos[cidx]], cube.edgeOri[cidx]);

				break;
			}
			case Cubie.Corner:{
				let s = cube.cornerOri[cidx];
				if(Math.floor(CORNERS[cidx][1] / 2) != 1) s = [0, 2, 1][s];

				C = shift(CORNERS[cube.cornerPos[cidx]], s);

				break;
			}
		}

		return new Map(S.map((s, i) => [s, C[i]]));
	});
}
function shift<T>(arr: T[], count: number): T[]{
	if(arr.length == 0) return [];

	let out = arr.slice();
	for(let i = 0; i < count; i++){
		out.unshift(out.pop()!);
	}
	return out;
}



const SQUARE = [
	{x: -1, y: -1, z: 0}, {x:  1, y: -1, z: 0},
	{x:  1, y:  1, z: 0}, {x: -1, y:  1, z: 0},
];

class Cube2D{
	raw: RubiksCube;

	private shapes: [string, T.Vec2[]][] = [];

	private static FACES: {[key in Side]: number[]} = {
		[Side.UP]:    [ 0,  1,  2,  3,  4,  5,  6,  7,  8],
		[Side.DOWN]:  [23, 24, 25, 20, 21, 22, 17, 18, 19],
		[Side.FRONT]: [ 6,  7,  8, 14, 15, 16, 23, 24, 25],
		[Side.BACK]:  [ 2,  1,  0, 11, 10,  9, 19, 18, 17],
		[Side.LEFT]:  [ 0,  3,  6,  9, 12, 14, 17, 20, 23],
		[Side.RIGHT]: [ 8,  5,  2, 16, 13, 11, 25, 22, 19],
	};

	constructor(cube?: RubiksCube){
		if(cube === undefined){
			cube = new RubiksCube();
		}
		this.raw = cube;

		const square: T.Vec2[] = SQUARE.map(({x, y}) => ({x: (x + 1) / 2, y: (y + 1) / 2}));

		const faceDist = 0.2;
		const cubieDist = 0.05;

		const faceInfo: {[key in Side]: T.Vec3} = {
			[Side.UP]:    {x: 1, y: 0, z: 0},
			[Side.DOWN]:  {x: 1, y: 2, z: 0},
			[Side.FRONT]: {x: 1, y: 1, z: 0},
			[Side.BACK]:  {x: 3, y: 1, z: 0},
			[Side.LEFT]:  {x: 0, y: 1, z: 0},
			[Side.RIGHT]: {x: 2, y: 1, z: 0},
		};

		for(let face: Side = 0; face < 6; face++){
			let f: T.Vec2 = {
				x: faceInfo[face].x * (3 + faceDist + cubieDist * 3),
				y: faceInfo[face].y * (3 + faceDist + cubieDist * 3),
			};

			for(let i = 0; i < 9; i++){
				let x = i % 3;
				let y = Math.floor(i / 3);

				this.shapes.push([
					"",
					square.map<T.Vec2>(s => {
						return {
							x: s.x + f.x + x * (1 + cubieDist),
							y: s.y + f.y + y * (1 + cubieDist),
						};
					}),
				]);
			}
		}

		const margin = 0.25;
		const scale = 1 / Math.max(...this.shapes.map(([, s]) => s.map(p => p.x + margin * 2)).flat()) * 2;
		const pos = {x: -1, y: -1, z: 0};

		for(let shape of this.shapes){
			for(let point of shape[1]){
				point.x = (point.x + margin) * scale + pos.x;
				point.y = (point.y + margin) * scale + pos.y;
			}
		}

		this.update();
	}

	public update(): void{
		const m = cubieMapping(this.raw);
		for(let face: Side = 0; face < 6; face++){
			for(let i = 0; i < 9; i++){
				this.shapes[face * 9 + i][0] = SIDE_COLORS[m[Cube2D.FACES[face][i]].get(face)!];
			}
		}
	}

	public getPoints(): [string, T.Vec2[]][]{
		this.update();
		return this.shapes;
	}
}

class Cube3D{
	public raw: RubiksCube;

	public baseTurnSpeedMS: number = 100;
	public reduceLatency: boolean = false;
	public aqueue: ({turn?: Turn} & Animation)[] = [];

	private root: T.Obj3 = new T.Obj3();
	private children: [number, Side, T.Obj3][] = [];

	private static MOVE_ROTATION_INCICES: Map<Move, [T.Vec3, number[]]> = new Map([
		[Move.U, [{x:  0, y:  1, z:  0}, [ 0,  1,  2,  3,  4,  5,  6,  7,  8].reverse()]],
		[Move.D, [{x:  0, y: -1, z:  0}, [17, 18, 19, 20, 21, 22, 23, 24, 25].reverse()]],
		[Move.F, [{x:  0, y:  0, z:  1}, [ 6,  7,  8, 14, 15, 16, 23, 24, 25].reverse()]],
		[Move.B, [{x:  0, y:  0, z: -1}, [ 0,  1,  2,  9, 10, 11, 17, 18, 19].reverse()]],
		[Move.L, [{x:  1, y:  0, z:  0}, [ 0,  3,  6,  9, 12, 14, 17, 20, 23].reverse()]],
		[Move.R, [{x: -1, y:  0, z:  0}, [ 2,  5,  8, 11, 13, 16, 19, 22, 25].reverse()]],

		[Move.M, [{x:  1, y:  0, z:  0}, [ 1,  4,  7, 10, 15, 18, 21, 24].reverse()]],
		[Move.E, [{x:  0, y:  1, z:  0}, [ 9, 10, 11, 12, 13, 14, 15, 16].reverse()]],
		[Move.S, [{x:  0, y:  0, z:  1}, [ 3,  4,  5, 12, 13, 20, 21, 22].reverse()]],

		[Move.u, [{x:  0, y:  1, z:  0}, [ 0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16].reverse()]],
		[Move.d, [{x:  0, y: -1, z:  0}, [ 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].reverse()]],
		[Move.f, [{x:  0, y:  0, z:  1}, [ 3,  4,  5,  6,  7,  8, 12, 13, 14, 15, 16, 20, 21, 22, 23, 24, 25].reverse()]],
		[Move.b, [{x:  0, y:  0, z: -1}, [ 0,  1,  2,  3,  4,  5,  9, 10, 11, 12, 13, 17, 18, 19, 20, 21, 22].reverse()]],
		[Move.l, [{x:  1, y:  0, z:  0}, [ 0,  1,  3,  4,  6,  7,  9, 10, 12, 14, 15, 17, 18, 20, 21, 23, 24].reverse()]],
		[Move.r, [{x: -1, y:  0, z:  0}, [ 1,  2,  4,  5,  7,  8, 10, 11, 13, 15, 16, 18, 19, 21, 22, 24, 25].reverse()]],

		[Move.x, [{x: -1, y:  0, z:  0}, [...new Array(26).keys()].reverse()]],
		[Move.y, [{x:  0, y:  1, z:  0}, [...new Array(26).keys()].reverse()]],
		[Move.z, [{x:  0, y:  0, z:  1}, [...new Array(26).keys()].reverse()]],
	]);

	constructor(cube?: RubiksCube){
		if(cube == undefined){
			cube = new RubiksCube();
		}
		this.raw = cube;

		const scale = 0.85;
		const square = SQUARE.map(({x, y, z}) => ({x: x * scale, y: y * scale, z: z * scale}));

		const sideInfo: {[key in Side]: [T.Vec3, T.Vec3]} = {
			[Side.UP]:    [{x:  0, y: -1, z:  0}, {x: 1, y: 0, z: 0}],
			[Side.DOWN]:  [{x:  0, y:  1, z:  0}, {x: 1, y: 0, z: 0}],
			[Side.FRONT]: [{x:  0, y:  0, z: -1}, {x: 0, y: 0, z: 1}],
			[Side.BACK]:  [{x:  0, y:  0, z:  1}, {x: 0, y: 0, z: 1}],
			[Side.LEFT]:  [{x: -1, y:  0, z:  0}, {x: 0, y: 1, z: 0}],
			[Side.RIGHT]: [{x:  1, y:  0, z:  0}, {x: 0, y: 1, z: 0}],
		};

		let pos: T.Vec3 = {x: 0, y: 0, z: 0};
		let i = 0;
		const m = cubieMapping(this.raw);
		for(let y = 0; y < 3; y++){
			for(let z = 0; z < 3; z++){
				for(let x = 0; x < 3; x++){
					if(x == 1 && y == 1 && z == 1) continue;

					let cubie = new T.Obj3();
					cubie.position = {
						x:  (x - 1) * 2 / 3,
						y:  (y - 1) * 2 / 3,
						z: -(z - 1) * 2 / 3,
					};
					cubie.scale = 1 / 3;

					for(const [side, color] of m[i].entries()){
						const [pos, axis] = sideInfo[side];

						let face = new T.Obj3();
						face.points = [[SIDE_COLORS[color], square]];
						face.position = pos;
						face.rotation = T.qFromAxisRotation(axis, -Math.PI / 2);

						this.children.push([i, side, face]);
						cubie.children.push(face);
					}

					this.root.children.push(cubie);
					i++;
				}
			}
		}
	}

	public update(): void{
		const m = cubieMapping(this.raw);
		this.children.forEach(([i, side, obj]) => {
			obj.points[0][0] = SIDE_COLORS[m[i].get(side)!];
		});
	}
	public rotate(turn: Turn){
		const [axis, indices] = Cube3D.MOVE_ROTATION_INCICES.get(turn.move)!;

		let rotateGroup: T.Obj3 | undefined;
		this.aqueue.push({
			turn,
			elapsed: 0,
			duration: this.baseTurnSpeedMS / (this.reduceLatency ? (this.aqueue.length + 2) / 2:1),
			update: function(){
				const amount = Math.PI / 2 * [1, 2, -1][turn.twist] * (this.elapsed / this.duration);
				rotateGroup!.rotation = T.qFromAxisRotation(axis, amount);
				return true;
			},
			start: () => {
				rotateGroup = new T.Obj3();
				for(const i of indices){
					rotateGroup.children.push(...this.root.children.splice(i, 1));
				}
				this.root.children.push(rotateGroup);
				return false;
			},
			end: () => {
				this.root.children.pop();
				for(let i = indices.length - 1; i > -1; i--){
					this.root.children.splice(indices[i], 0, rotateGroup!.children.pop()!);
				}

				this.raw.turn(turn);
				this.update();
				return true;
			},
		});
	};

	public getGroup(): T.Obj3{
		this.update();
		return this.root;
	}
}

const RUBIKS_KEY_BINDS: Map<string, Turn> = new Map([
	["KeyJ", {move: Move.U, twist: Twist.CW }],
	["KeyF", {move: Move.U, twist: Twist.CCW}],
	["KeyS", {move: Move.D, twist: Twist.CW }],
	["KeyL", {move: Move.D, twist: Twist.CCW}],
	["KeyH", {move: Move.F, twist: Twist.CW }],
	["KeyG", {move: Move.F, twist: Twist.CCW}],
	["KeyW", {move: Move.B, twist: Twist.CW }],
	["KeyO", {move: Move.B, twist: Twist.CCW}],
	["KeyD", {move: Move.L, twist: Twist.CW }],
	["KeyE", {move: Move.L, twist: Twist.CCW}],
	["KeyI", {move: Move.R, twist: Twist.CW }],
	["KeyK", {move: Move.R, twist: Twist.CCW}],

	["KeyV",   {move: Move.l, twist: Twist.CW }],
	["KeyR",   {move: Move.l, twist: Twist.CCW}],
	["KeyU",   {move: Move.r, twist: Twist.CW }],
	["KeyM",   {move: Move.r, twist: Twist.CCW}],
	["Comma",  {move: Move.u, twist: Twist.CW }],
	["KeyC",   {move: Move.u, twist: Twist.CCW}],
	["KeyZ",   {move: Move.d, twist: Twist.CW }],
	["Slash",  {move: Move.d, twist: Twist.CCW}],
	["KeyX",   {move: Move.M, twist: Twist.CCW}],
	["Period", {move: Move.M, twist: Twist.CCW}],

	["Semicolon", {move: Move.y, twist: Twist.CW }],
	["KeyA",      {move: Move.y, twist: Twist.CCW}],
	["KeyP",      {move: Move.z, twist: Twist.CW }],
	["KeyQ",      {move: Move.z, twist: Twist.CCW}],
	["KeyY",      {move: Move.x, twist: Twist.CW }],
	["KeyN",      {move: Move.x, twist: Twist.CCW}],
]);


function RubiksBase({cube: raw, size, onTurn, other} : {cube?: RubiksCube, size?: number, onTurn?: (arg: Turn) => void, other?: React.HTMLProps<HTMLCanvasElement>}): [Cube3D, JSX.Element]{
	let canvas = useRef<HTMLCanvasElement>(null);
	let [cube,] = useState(() => new Cube3D(raw));
	let [root, setRoot] = useState(() => cube.getGroup());

	const VIEW_SIZE = size ?? 200;
	const VIEW_SCALE = 4; // lower values -> perspective projection ; higher values -> orthographic projection

	const updateRoot = () => {
		let out = cube.getGroup();

		let tmp = new T.Obj3();
		tmp.children.push(out);
		tmp.rotation = T.qFromAxisRotation({x: 1, y: 0, z: 0}, Math.PI / 4);
		out = tmp;

		let zratio = 2;
		out.position.z = 8;
		out.scale = out.position.z / (zratio * VIEW_SCALE);

		setRoot(out);
		root = out;
	};

	useEffect(() => {
		if(!canvas.current) return;

		canvas.current.width = VIEW_SIZE;
		canvas.current.height = VIEW_SIZE;

		updateRoot();
		render();
	}, [canvas]);

	const render = () => {
		if(!canvas.current) return;

		let ctx = canvas.current?.getContext("2d")!;
		ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);

		const points = root.getPoints();
		points.sort(([, a], [, b]) => {
			return Math.max(...b.map(({z}) => z)) - Math.max(...a.map(({z}) => z));
		});
		for(let [color, square] of points){
			if(Math.min(...square.map(({x, y, z}) => z)) <= 1) continue;

			square = square.map(({x, y, z}) => ({x: x / z, y: y / z, z: z}));
			square = square.map(({x, y, z}) => ({x: x * VIEW_SCALE, y: y * VIEW_SCALE, z: z}));
			square = square.map(({x, y, z}) => ({x: (x + 1) * VIEW_SIZE / 2, y: (y + 1) * VIEW_SIZE / 2, z: 0}));

			T.drawPoints(ctx, square, color);
		}
	};

	useEffect(() => {
		let ani: (typeof cube.aqueue)[number] | undefined;
		let handle: number | undefined;

		let prev = new Date().getTime();
		const update = () => {
			const now = new Date().getTime();
			const delta = now - prev;

			let flag = false;

			if(ani == undefined && cube.aqueue.length > 0){
				ani = cube.aqueue.shift()!;
				ani.elapsed = 0;
				if(ani.start()) flag = true;

				if(onTurn !== undefined && ani.turn !== undefined){
					onTurn(ani.turn);
				}
			}

			if(ani){
				ani.elapsed += delta;
				if(ani.elapsed >= ani.duration){
					if(ani.end()) flag = true;
					ani = undefined;
				}else{
					if(ani.update()) flag = true;
				}
			}

			if(flag) render();
			prev = now;

			handle = requestAnimationFrame(update);
		};
		update();

		return () => {
			if(handle !== undefined) cancelAnimationFrame(handle!)
		};
	}, []);

	return [cube, <canvas {...other} ref={canvas}></canvas>];
}
export function Rubiks3D({cube: raw, ...other}: Parameters<typeof RubiksBase>[0]): JSX.Element{
	const [cube, out] = RubiksBase({cube: raw, ...other});
	return out;
}
export function RubiksAnimation({cube: rawCube, turns: rawTurns, ...other}: {turns?: string} & Parameters<typeof RubiksBase>[0]): JSX.Element{
	const [cube, out] = RubiksBase({cube: rawCube?.clone(), ...other});
	cube.baseTurnSpeedMS = 400;

	const turns: Turn[] = rawTurns !== undefined ? RubiksCube.parseTurns(rawTurns):[];
	const init = cube.raw.clone();

	useEffect(() => {
		const padding = {
			elapsed: 0,
			duration: 500,
			update: () => false,
			start: () => false,
			end: () => false,
		};

		const kernel = {
			elapsed: 0,
			duration: 500,
			update: function(){
				return false;
			},
			start: function(){
				turns.forEach(turn => cube.rotate(turn));
				return false;
			},
			end: function(){
				cube.raw = init.clone();
				cube.update();

				cube.aqueue.push(this);
				cube.aqueue.push(padding);
				return true;
			},
		};
		cube.aqueue.push(kernel);
	}, []);

	return out;
}
export function RubiksInput({cube: raw, ...other}: Parameters<typeof RubiksBase>[0]): JSX.Element{
	const [cube, out] = RubiksBase({cube: raw?.clone(), ...other});
	cube.reduceLatency = true;

	useEffect(() => {
		const listener = (ev: KeyboardEvent) => {
			if(RUBIKS_KEY_BINDS.has(ev.code)){
				cube.rotate(RUBIKS_KEY_BINDS.get(ev.code)!);
			}
		};
		document.addEventListener("keydown", listener);

		return () => document.removeEventListener("keydown", listener);
	}, []);

	return out;
}

export function Rubiks2D({cube: raw, size, other}: {cube?: RubiksCube, size?: number, other?: React.HTMLProps<HTMLCanvasElement>}): JSX.Element{
	let canvas = useRef<HTMLCanvasElement>(null);
	let [cube,] = useState(new Cube2D(raw));

	if(size === undefined) size = 200;

	useEffect(() => {
		if(!canvas.current) return;

		const points = cube.getPoints();

		canvas.current.width = size;
		canvas.current.height = size * (
			Math.max(...points.map(([, s]) => Math.max(...s.map(p => (p.y + 1) / 2)))) /
			Math.max(...points.map(([, s]) => Math.max(...s.map(p => (p.x + 1) / 2))))
		);

		let ctx = canvas.current?.getContext("2d")!;
		ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
		for(let [color, square] of points){
			square = square.map(({x, y}) => ({x: (x + 1) / 2 * size, y: (y + 1) / 2 * size, z: 0}));
			T.drawPoints(ctx, square, color);
		}
	}, [canvas]);

	return <canvas {...other} ref={canvas}></canvas>
}
export function Rubiks2DOLL({cube: raw, size: rawSize, other}: {cube?: RubiksCube, size?: number, other?: React.HTMLProps<HTMLCanvasElement>}): JSX.Element{
	const size = rawSize ?? 200;
	const canvas = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if(canvas.current === undefined) return;

		canvas.current!.width = size;
		canvas.current!.height = size;

		const M = cubieMapping(raw ?? new RubiksCube()).slice(0, 9);

		const TOP = new Array(9).fill(0).map((_, i) => i);

		const VALUES: [[number, number], Side][] = [
			                     [[1, 0], Side.BACK],  [[2, 0], Side.BACK ], [[3, 0], Side.BACK ],
			[[0, 1], Side.LEFT], [[1, 1], Side.UP  ],  [[2, 1], Side.UP   ], [[3, 1], Side.UP   ], [[4, 1], Side.RIGHT],
			[[0, 2], Side.LEFT], [[1, 2], Side.UP  ],  [[2, 2], Side.UP   ], [[3, 2], Side.UP   ], [[4, 2], Side.RIGHT],
			[[0, 3], Side.LEFT], [[1, 3], Side.UP  ],  [[2, 3], Side.UP   ], [[3, 3], Side.UP   ], [[4, 3], Side.RIGHT],
			                     [[1, 4], Side.FRONT], [[2, 4], Side.FRONT], [[3, 4], Side.FRONT],
		];

		const square: T.Vec2[] = SQUARE.map(({x, y}) => ({x: (x + 1) / 2, y: (y + 1) / 2}));

		let ctx = canvas.current!.getContext("2d")!;
		ctx.clearRect(0, 0, canvas.current!.width, canvas.current!.height);

		const margin = 0.1;
		const scale = (size - 2) / (5 * (1 + margin));
		ctx.setTransform(1, 0, 0, 1, 1, 1);

		const MASK = M[4].get(Side.UP)!;
		const GRAY = "#505050";

		const counter: {[key in Side]: number} = {
			[Side.UP]:    0,
			[Side.DOWN]:  0,
			[Side.FRONT]: 0,
			[Side.BACK]:  0,
			[Side.LEFT]:  0,
			[Side.RIGHT]: 0,
		};
		for(const [[x, y], side] of VALUES){
			const edge = x % 4 == 0 || y % 4 == 0;
			const idx = counter[side]++;
			const arr = M.filter(m => m.has(side));

			const value = arr[idx].get(side)!;
			let color = SIDE_COLORS[value];
			if(value !== MASK){
				if(edge) continue;
				color = GRAY;
			}

			let sq = square;
			if(edge){
				const scale = 0.2;
				if(x % 4 == 0){
					sq = sq.map(s => ({x: s.x * scale + (x == 0 ? 1 - scale:0), y: s.y}));
				}else{
					sq = sq.map(s => ({x: s.x, y: s.y * scale + (y == 0 ? 1 - scale:0)}));
				}
			}
			sq = sq.map(s => ({x: s.x + x * (1 + margin), y: s.y + y * (1 + margin)}));
			sq = sq.map(s => ({x: s.x * scale, y: s.y * scale}));
			T.drawPoints(ctx, sq, color);
		}
	}, [canvas]);

	return <canvas ref={canvas} {...other}></canvas>
}
export function Rubiks2DPLL({cube: raw, size: rawSize, other}: {cube?: RubiksCube, size?: number, other?: React.HTMLProps<HTMLCanvasElement>}): JSX.Element{
	const size = rawSize ?? 200;
	const canvas = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if(canvas.current === undefined) return;

		canvas.current!.width = size;
		canvas.current!.height = size;

		const M = cubieMapping(raw ?? new RubiksCube()).slice(0, 9);

		const TOP = new Array(9).fill(0).map((_, i) => i);

		const VALUES: [[number, number], Side][] = [
			                     [[1, 0], Side.BACK],  [[2, 0], Side.BACK ], [[3, 0], Side.BACK ],
			[[0, 1], Side.LEFT], [[1, 1], Side.UP  ],  [[2, 1], Side.UP   ], [[3, 1], Side.UP   ], [[4, 1], Side.RIGHT],
			[[0, 2], Side.LEFT], [[1, 2], Side.UP  ],  [[2, 2], Side.UP   ], [[3, 2], Side.UP   ], [[4, 2], Side.RIGHT],
			[[0, 3], Side.LEFT], [[1, 3], Side.UP  ],  [[2, 3], Side.UP   ], [[3, 3], Side.UP   ], [[4, 3], Side.RIGHT],
			                     [[1, 4], Side.FRONT], [[2, 4], Side.FRONT], [[3, 4], Side.FRONT],
		];

		const square: T.Vec2[] = SQUARE.map(({x, y}) => ({x: (x + 1) / 2, y: (y + 1) / 2}));

		let ctx = canvas.current!.getContext("2d")!;
		ctx.clearRect(0, 0, canvas.current!.width, canvas.current!.height);

		const margin = 0.1;
		const scale = (size - 2) / (5 * (1 + margin));
		ctx.setTransform(1, 0, 0, 1, 1, 1);

		const counter: {[key in Side]: number} = {
			[Side.UP]:    0,
			[Side.DOWN]:  0,
			[Side.FRONT]: 0,
			[Side.BACK]:  0,
			[Side.LEFT]:  0,
			[Side.RIGHT]: 0,
		};
		for(const [[x, y], side] of VALUES){
			const edge = x % 4 == 0 || y % 4 == 0;
			const idx = counter[side]++;
			const arr = M.filter(m => m.has(side));

			let sq = square;
			if(edge){
				const scale = 0.3;
				if(x % 4 == 0){
					sq = sq.map(s => ({x: s.x * scale + (x == 0 ? 1 - scale:0), y: s.y}));
				}else{
					sq = sq.map(s => ({x: s.x, y: s.y * scale + (y == 0 ? 1 - scale:0)}));
				}
			}
			sq = sq.map(s => ({x: s.x + x * (1 + margin), y: s.y + y * (1 + margin)}));
			sq = sq.map(s => ({x: s.x * scale, y: s.y * scale}));
			T.drawPoints(ctx, sq, SIDE_COLORS[arr[idx].get(side)!]);
		}
	}, [canvas]);

	return <canvas ref={canvas} {...other}></canvas>
}
