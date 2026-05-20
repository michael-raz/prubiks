import { useEffect, useRef, useState } from "react";

import type { Turn } from "./cube";
import { Move, RubiksCube, Side, Twist } from "./cube";

interface Color{
	r: number,
	g: number,
	b: number,
}
interface Vec3{
	x: number;
	y: number;
	z: number;
};
interface Quat{
	x: number;
	y: number;
	z: number;
	w: number;
};

function colorToHex(color: Color){
	return `#${Math.floor(color.r * 255).toString(16).padStart(2, "0")}${Math.floor(color.g * 255).toString(16).padStart(2, "0")}${Math.floor(color.b * 255).toString(16).padStart(2, "0")}`
}

function vMag(vec: Vec3): number{
	return Math.sqrt(vec.x * vec.x + vec.y * vec.y + vec.z * vec.z);
}
function vecToQuat(vec: Vec3): Quat{
	return {
		x: vec.x,
		y: vec.y,
		z: vec.z,
		w: 0,
	};
}

function qMag(q: Quat): number{
	return Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
}
function qInv(q: Quat): Quat{
	const m = 1 / (q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
	const out: Quat = {
		x: -q.x * m,
		y: -q.y * m,
		z: -q.z * m,
		w:  q.w * m,
	};
	return out;
}
function qMul(a: Quat, b: Quat): Quat{
	return {
		x:  a.x * b.w + a.y * b.z - a.z * b.y + a.w * b.x,
		y: -a.x * b.z + a.y * b.w + a.z * b.x + a.w * b.y,
		z:  a.x * b.y - a.y * b.x + a.z * b.w + a.w * b.z,
		w: -a.x * b.x - a.y * b.y - a.z * b.z + a.w * b.w,
	};
}
function qFromAxisRotation(axis: Vec3, rotation: number): Quat{
	const mag = vMag(axis);

	const C = Math.cos(rotation / 2);
	const S = Math.sin(rotation / 2);
	return {
		x: S * axis.x / mag,
		y: S * axis.y / mag,
		z: S * axis.z / mag,
		w: C,
	};
}


function shift<T>(arr: T[], count: number): T[]{
	if(arr.length == 0) return [];

	let out = arr.slice();
	for(let i = 0; i < count; i++){
		out.unshift(out.pop()!);
	}
	return out;
}
function applyRotation(point: Quat, q: Quat): Quat{
	return qMul(qMul(q, point), qInv(q));
}

class Group{
	points: [string, Vec3[]][] = [];
	children: Group[] = [];

	position: Vec3 = {x: 0, y: 0, z: 0};
	scale: number = 1.0;
	rotation: Quat = {x: 0, y: 0, z: 0, w: 1};

	public getPoints(): [string, Vec3[]][]{
		let out: [string, Vec3[]][] = [...this.points.map<[string, Vec3[]]>(p => [p[0], p[1].slice()])];

		for(const child of this.children){
			out.push(...child.getPoints());
		}

		for(let i = 0; i < out.length; i++){
			const [color, points] = out[i];
			for(let j = 0; j < points.length; j++){
				let tmp = applyRotation(vecToQuat(out[i][1][j]), this.rotation);

				tmp.x = tmp.x * this.scale + this.position.x;
				tmp.y = tmp.y * this.scale + this.position.y;
				tmp.z = tmp.z * this.scale + this.position.z;

				out[i][1][j] = tmp;
			}
		}

		return out;
	}
}

const COLORS = {
	BLUE: {r: 0, g: 0, b: 1},
	GREEN: {r: 0, g: 1, b: 0},
	ORANGE: {r: 1, g: 0.5, b: 0},
	RED: {r: 1, g: 0, b: 0},
	WHITE: {r: 1, g: 1, b: 1},
	YELLOW: {r: 1, g: 1, b: 0},
}

interface Animation{
	elapsed: number;
	duration: number;
	update: () => void;
	start: () => void;
	end: () => void;
}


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
	[Cubie.Corner, 2], [Cubie.Edge,   1], [Cubie.Corner, 3],
	[Cubie.Edge,   2], [Cubie.Center, 0], [Cubie.Edge,   3],
	[Cubie.Corner, 0], [Cubie.Edge,   0], [Cubie.Corner, 1],

	[Cubie.Edge,  10], [Cubie.Center, 3], [Cubie.Edge,  11],
	[Cubie.Center, 4],                    [Cubie.Center, 5],
	[Cubie.Edge,   8], [Cubie.Center, 2], [Cubie.Edge,   9],

	[Cubie.Corner, 6], [Cubie.Edge,   5], [Cubie.Corner, 7],
	[Cubie.Edge,   6], [Cubie.Center, 1], [Cubie.Edge,   7],
	[Cubie.Corner, 4], [Cubie.Edge,   4], [Cubie.Corner, 5],
];

class Cube2D{
	raw: RubiksCube;

	private root: Group = new Group();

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

		const SQUARE = [
			{x: 0, y: 0, z: 0}, {x: 1, y: 0, z: 0},
			{x: 1, y: 1, z: 0}, {x: 0, y: 1, z: 0},
		];

		const faceDist = 0.2;
		const cubieDist = 0.05;

		const faceInfo: {[key in Side]: Vec3} = {
			[Side.UP]:    {x: 1, y: 0, z: 0},
			[Side.DOWN]:  {x: 1, y: 2, z: 0},
			[Side.FRONT]: {x: 1, y: 1, z: 0},
			[Side.BACK]:  {x: 3, y: 1, z: 0},
			[Side.LEFT]:  {x: 0, y: 1, z: 0},
			[Side.RIGHT]: {x: 2, y: 1, z: 0},
		};

		for(let face: Side = 0; face < 6; face++){
			let f = new Group();
			f.position = {
				x: faceInfo[face].x * (3 + faceDist + cubieDist * 3),
				y: faceInfo[face].y * (3 + faceDist + cubieDist * 3),
				z: 0,
			};

			for(let i = 0; i < 9; i++){
				let x = i % 3;
				let y = Math.floor(i / 3);

				let tmp = new Group();
				tmp.position = {x: x * (1 + cubieDist), y: y * (1 + cubieDist), z: 0};
				tmp.points = [[this.getPiece(Cube2D.FACES[face][i], face), SQUARE]];

				f.children.push(tmp);
			}
			this.root.children.push(f);
		}

		this.root.scale = 1 / Math.max(...this.root.getPoints().map(([, s]) => Math.max(...s.map(p => p.x)))) * 2;
		this.root.position = {x: -1, y: -1, z: 0};
	}

	private getPieceSides(idx: number): Side[]{
		const [cType, cidx] = CUBIES[idx];
		return [CENTERS, EDGES, CORNERS][cType][cidx];
	}
	private getPieceColors(idx: number): string[]{
		const [cType, cidx] = CUBIES[idx];
		switch(cType){
			case Cubie.Center:{
				return CENTERS[this.raw.centers[cidx]].map(s => SIDE_COLORS[s]);
			}
			case Cubie.Edge:{
				return shift(EDGES[this.raw.edgePos[cidx]], this.raw.edgeOri[cidx]).map(s => SIDE_COLORS[s]);
			}
			case Cubie.Corner:{
				let s = this.raw.cornerOri[cidx];
				if(Math.floor(CORNERS[cidx][1] / 2) != 1) s = [0, 2, 1][s];

				let out = shift(CORNERS[this.raw.cornerPos[cidx]], s);

				return out.map(s => SIDE_COLORS[s]);
			}
		}
	}
	private getPiece(idx: number, side: Side): string{
		const s = this.getPieceSides(idx);
		return this.getPieceColors(idx)[s.indexOf(side)];
	}

	public update(): void{
		for(let face: Side = 0; face < 6; face++){
			let f = this.root.children[face];
			for(let i = 0; i < 9; i++){
				f.children[i].points[0][0] = this.getPiece(Cube2D.FACES[face][i], face);
			}
		}
	}

	public getGroup(): Group{
		this.update();
		return this.root;
	}
}

class Cube3D{
	raw: RubiksCube;

	private root: Group = new Group();

	constructor(cube?: RubiksCube){
		if(cube == undefined){
			cube = new RubiksCube();
		}
		this.raw = cube;

		const SCALE = 0.85;
		const SQUARE = [
			{x: -1, y: -1, z: 0}, {x:  1, y: -1, z: 0},
			{x:  1, y:  1, z: 0}, {x: -1, y:  1, z: 0},
		].map(({x, y, z}) => ({x: x * SCALE, y: y * SCALE, z: z * SCALE}));

		const sideInfo: {[key in Side]: [Vec3, Vec3]} = {
			[Side.UP]:    [{x:  0, y: -1, z:  0}, {x: 1, y: 0, z: 0}],
			[Side.DOWN]:  [{x:  0, y:  1, z:  0}, {x: 1, y: 0, z: 0}],
			[Side.FRONT]: [{x:  0, y:  0, z: -1}, {x: 0, y: 0, z: 1}],
			[Side.BACK]:  [{x:  0, y:  0, z:  1}, {x: 0, y: 0, z: 1}],
			[Side.LEFT]:  [{x: -1, y:  0, z:  0}, {x: 0, y: 1, z: 0}],
			[Side.RIGHT]: [{x:  1, y:  0, z:  0}, {x: 0, y: 1, z: 0}],
		};

		let pos: Vec3 = {x: 0, y: 0, z: 0};
		let i = 0;
		for(let y = 0; y < 3; y++){
			for(let z = 0; z < 3; z++){
				for(let x = 0; x < 3; x++){
					if(x == 1 && y == 1 && z == 1) continue;

					let cubie = new Group();
					cubie.position = {
						x:  (x - 1) * 2 / 3,
						y:  (y - 1) * 2 / 3,
						z: -(z - 1) * 2 / 3,
					};
					cubie.scale = 1 / 3;

					cubie.children.push(...this.getPiece(i).map(([side, color]) => {
						const [pos, axis] = sideInfo[side];

						let tmp = new Group();
						tmp.points = [[color, SQUARE]];
						tmp.position = pos;
						tmp.rotation = qFromAxisRotation(axis, -Math.PI / 2);

						return tmp;
					}));
					this.root.children.push(cubie);

					i++;
				}
			}
		}
	}

	private getPieceSides(idx: number): Side[]{
		const [cType, cidx] = CUBIES[idx];
		return [CENTERS, EDGES, CORNERS][cType][cidx];
	}
	private getPieceColors(idx: number): string[]{
		const [cType, cidx] = CUBIES[idx];
		switch(cType){
			case Cubie.Center:{
				return CENTERS[this.raw.centers[cidx]].map(s => SIDE_COLORS[s]);
			}
			case Cubie.Edge:{
				return shift(EDGES[this.raw.edgePos[cidx]], this.raw.edgeOri[cidx]).map(s => SIDE_COLORS[s]);
			}
			case Cubie.Corner:{
				let s = this.raw.cornerOri[cidx];
				if(Math.floor(CORNERS[cidx][1] / 2) != 1) s = [0, 2, 1][s];

				let out = shift(CORNERS[this.raw.cornerPos[cidx]], s);

				return out.map(s => SIDE_COLORS[s]);
			}
		}
	}
	private getPiece(idx: number): [Side, string][]{
		const s = this.getPieceSides(idx);
		return this.getPieceColors(idx).map((c, i) => [s[i], c]);
	}

	public update(): void{
		for(let i = 0; i < this.root.children.length; i++){
			this.getPieceColors(i).forEach((c, j) => {
				this.root.children[i].children[j].points[0][0] = c;
			});
		}
	}

	public getGroup(): Group{
		this.update();
		return this.root;
	}
}

export function Rubiks2D({cube: raw}: {cube?: RubiksCube}){
	const VIEW_SIZE = 800;

	let canvas = useRef<HTMLCanvasElement>(null);
	let [cube,] = useState(new Cube2D(raw));

	useEffect(() => {
		if(!canvas.current) return;

		const points = cube.getGroup().getPoints();

		canvas.current.width = VIEW_SIZE;
		canvas.current.height = VIEW_SIZE * (
			Math.max(...points.map(([, s]) => Math.max(...s.map(p => (p.y + 1) / 2)))) /
			Math.max(...points.map(([, s]) => Math.max(...s.map(p => (p.x + 1) / 2))))
		);

		let ctx = canvas.current?.getContext("2d")!;
		ctx.fillStyle = "purple";
		ctx.fillRect(0, 0, canvas.current.width, canvas.current.height);
		for(let [color, square] of points){
			square = square.map(({x, y, z}) => ({x: (x + 1) / 2 * VIEW_SIZE, y: (y + 1) / 2 * VIEW_SIZE, z: z}));

			ctx.fillStyle = color;

			ctx.beginPath();
			ctx.moveTo(square[0].x, square[0].y);
			for(const p of square.slice(1)){
				ctx.lineTo(p.x, p.y);
			}

			ctx.fill();
			ctx.lineTo(square[0].x, square[0].y);
			ctx.stroke();
		}
	}, [canvas])

	return <canvas ref={canvas}></canvas>;
}

export function Rubiks3D({}){
	const VIEW_SIZE = 800;
	const VIEW_SCALE = 4;

	let canvas = useRef<HTMLCanvasElement>(null);
	let [cube,] = useState(() => new Cube3D());
	let [root, setRoot] = useState(() => cube.getGroup());

	const updateRoot = () => {
		let out = cube.getGroup();

		let tmp = new Group();
		tmp.children.push(out);
		tmp.rotation = qFromAxisRotation({x: 1, y: 0, z: 0}, Math.PI / 4);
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

		const keys: Map<string, () => void> = new Map([
			["KeyJ", () => rotate({move: Move.U, twist: Twist.CW })],
			["KeyF", () => rotate({move: Move.U, twist: Twist.CCW})],
			["KeyS", () => rotate({move: Move.D, twist: Twist.CW })],
			["KeyL", () => rotate({move: Move.D, twist: Twist.CCW})],
			["KeyH", () => rotate({move: Move.F, twist: Twist.CW })],
			["KeyG", () => rotate({move: Move.F, twist: Twist.CCW})],
			["KeyW", () => rotate({move: Move.B, twist: Twist.CW })],
			["KeyO", () => rotate({move: Move.B, twist: Twist.CCW})],
			["KeyD", () => rotate({move: Move.L, twist: Twist.CW })],
			["KeyE", () => rotate({move: Move.L, twist: Twist.CCW})],
			["KeyI", () => rotate({move: Move.R, twist: Twist.CW })],
			["KeyK", () => rotate({move: Move.R, twist: Twist.CCW})],

			["KeyV",   () => rotate({move: Move.l, twist: Twist.CW })],
			["KeyR",   () => rotate({move: Move.l, twist: Twist.CCW})],
			["KeyU",   () => rotate({move: Move.r, twist: Twist.CW })],
			["KeyM",   () => rotate({move: Move.r, twist: Twist.CCW})],
			["Comma",  () => rotate({move: Move.u, twist: Twist.CW })],
			["KeyC",   () => rotate({move: Move.u, twist: Twist.CCW})],
			["KeyZ",   () => rotate({move: Move.d, twist: Twist.CW })],
			["Slash",  () => rotate({move: Move.d, twist: Twist.CCW})],
			["KeyX",   () => rotate({move: Move.M, twist: Twist.CCW})],
			["Period", () => rotate({move: Move.M, twist: Twist.CCW})],

			["Semicolon", () => rotate({move: Move.y, twist: Twist.CW })],
			["KeyA",      () => rotate({move: Move.y, twist: Twist.CCW})],
			["KeyP",      () => rotate({move: Move.z, twist: Twist.CW })],
			["KeyQ",      () => rotate({move: Move.z, twist: Twist.CCW})],
			["KeyY",      () => rotate({move: Move.x, twist: Twist.CW })],
			["KeyN",      () => rotate({move: Move.x, twist: Twist.CCW})],
		]);

		document.addEventListener("keydown", ev => {
			if(keys.has(ev.code)){
				keys.get(ev.code)!();
			}
		});

		updateRoot();
		render();
	}, [canvas]);

	const render = () => {
		if(!canvas.current) return;

		let ctx = canvas.current?.getContext("2d")!;
		ctx.fillStyle = "purple";
		ctx.fillRect(0, 0, canvas.current.width, canvas.current.height);

		const points = root.getPoints();
		points.sort(([, a], [, b]) => {
			return Math.max(...b.map(({z}) => z)) - Math.max(...a.map(({z}) => z));
		});
		for(let [color, square] of points){
			if(Math.min(...square.map(({x, y, z}) => z)) <= 1) continue;

			square = square.map(({x, y, z}) => ({x: x / z, y: y / z, z: z}));
			square = square.map(({x, y, z}) => ({x: x * VIEW_SCALE, y: y * VIEW_SCALE, z: z}));
			square = square.map(({x, y, z}) => ({x: (x + 1) * VIEW_SIZE / 2, y: (y + 1) * VIEW_SIZE / 2, z: 0}));

			ctx.fillStyle = color;

			ctx.beginPath();
			ctx.moveTo(square[0].x, square[0].y);
			for(const p of square.slice(1)){
				ctx.lineTo(p.x, p.y);
			}

			ctx.fill();
			ctx.lineTo(square[0].x, square[0].y);
			ctx.stroke();
		}
	};

	let aqueue = useRef<Animation[]>([]);
	let rotateGroup = useRef<Group>(null);
	const rotate = (turn: Turn) => {
		const MOVE_ROTATION_INCICES: Map<Move, [Vec3, number[]]> = new Map([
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
		const [axis, indices] = MOVE_ROTATION_INCICES.get(turn.move)!;
		const cubeGroup = root.children[0];

		const out: Animation = {
			elapsed: 0,
			duration: 80,
			update: function(){
				const amount = Math.PI / 2 * [1, 2, -1][turn.twist] * this.elapsed / this.duration;
				rotateGroup.current!.rotation = qFromAxisRotation(axis, amount);
			},
			start: function(){
				rotateGroup.current = new Group();
				for(const i of indices){
					rotateGroup.current.children.push(...cubeGroup.children.splice(i, 1));
				}
				cubeGroup.children.push(rotateGroup.current);
			},
			end: () => {
				cubeGroup.children.pop();
				for(const i of indices.reverse()){
					cubeGroup.children.splice(i, 0, rotateGroup.current!.children.pop()!);
				}

				cube.raw.turn(turn);
				updateRoot();
			},
		};
		aqueue.current.push(out);
	};

	useEffect(() => {
		let ani: Animation | undefined;
		let handle: number | undefined;

		let prev = new Date().getTime();
		const update = () => {
			const now = new Date().getTime();

			if(ani == undefined && aqueue.current.length > 0){
				ani = aqueue.current.shift()!;
				ani.elapsed = 0;
				ani.start();
			}

			if(ani){
				ani.elapsed += now - prev;
				if(ani.elapsed >= ani.duration){
					ani.end();
					ani = undefined;
				}else{
					ani.update();
				}
			}

			prev = now;
			render();

			handle = requestAnimationFrame(update);
		}
		update();

		return () => {
			if(handle !== undefined) cancelAnimationFrame(handle!)
		};
	}, []);

	return <canvas ref={canvas}></canvas>;
}
