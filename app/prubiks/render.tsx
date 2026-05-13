import { useEffect, useRef } from "react";

import type { Turn } from "./cube";
import { RubiksCube, Side, Twist } from "./cube";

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

function applyRotation(point: Quat, q: Quat): Quat{
	return qMul(qMul(q, point), qInv(q));
}

class Group{
	points: [Color, Vec3[]][] = [];
	children: Group[] = [];

	position: Vec3 = {x: 0, y: 0, z: 0};
	scale: number = 1.0;
	rotation: Quat = {x: 0, y: 0, z: 0, w: 1};

	public getPoints(): [Color, Vec3[]][]{
		let out: [Color, Vec3[]][] = [...this.points];

		for(const child of this.children){
			out.push(...child.getPoints());
		}

		out = out.map(([color, points]) => {
			return [color, points.map(p => {
				let tmp: Vec3 = {...p};

				tmp = applyRotation(vecToQuat(tmp), this.rotation);

				tmp.x = tmp.x * this.scale + this.position.x;
				tmp.y = tmp.y * this.scale + this.position.y;
				tmp.z = tmp.z * this.scale + this.position.z;

				return tmp;
			})];
		});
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

class Cube3D{
	cube: RubiksCube;

	private root: Group = new Group();

	constructor(cube?: RubiksCube){
		if(cube == undefined){
			cube = new RubiksCube();
		}
		this.cube = cube;
	}

	private shift<T>(arr: T[], count: number): T[]{
		if(arr.length == 0) return [];

		let out = arr.slice();
		for(let i = 0; i < count; i++){
			out.unshift(out.pop()!);
		}
		return out;
	}

	public update(): void{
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

		const sideColors: {[key in Side]: Color} = {
			[Side.UP]:    COLORS.WHITE,
			[Side.DOWN]:  COLORS.YELLOW,
			[Side.FRONT]: COLORS.GREEN,
			[Side.BACK]:  COLORS.BLUE,
			[Side.LEFT]:  COLORS.ORANGE,
			[Side.RIGHT]: COLORS.RED,
		};

		const edges = [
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

		const corners = [
			[Side.UP,   Side.FRONT, Side.LEFT ], // 0
			[Side.UP,   Side.RIGHT, Side.FRONT], // 1
			[Side.UP,   Side.LEFT,  Side.BACK ], // 2
			[Side.UP,   Side.BACK,  Side.RIGHT], // 3
			[Side.DOWN, Side.LEFT,  Side.FRONT], // 4
			[Side.DOWN, Side.FRONT, Side.RIGHT], // 5
			[Side.DOWN, Side.BACK,  Side.LEFT ], // 6
			[Side.DOWN, Side.RIGHT, Side.BACK ], // 7
		];

		const getEdge = (idx: number) => this.shift(edges[this.cube.edgePos[idx]], this.cube.edgeOri[idx]).map(s => sideColors[s]);
		const getCorner = (idx: number) => {
			let s = this.cube.cornerOri[idx]
			if(Math.floor(corners[idx][1] / 2) != 1) s = [0, 2, 1][s];

			let out = this.shift(corners[this.cube.cornerPos[idx]], s);

			return out.map(s => sideColors[s]);
		}
		const arreq = <T,>(arr1: T[], arr2: T[]) => {
			if(arr1.length != arr2.length) return false;
			return arr1.every((a, i) => a == arr2[i]);
		};
		const cubeFaces: [Side, Color][][] = [
			corners[2],
			edges[1],
			corners[3],
			edges[2],
			[Side.UP],
			edges[3],
			corners[0],
			edges[0],
			corners[1],
			edges[10],
			[Side.BACK],
			edges[11],
			[Side.LEFT],
			[Side.RIGHT],
			edges[8],
			[Side.FRONT],
			edges[9],
			corners[6],
			edges[5],
			corners[7],
			edges[6],
			[Side.DOWN],
			edges[7],
			corners[4],
			edges[4],
			corners[5],
			corners[2],
			edges[1],
			corners[3],
			edges[2],
			[Side.UP],
			edges[3],
			corners[0],
			edges[0],
			corners[1],
			edges[10],
			[Side.BACK],
			edges[11],
			[Side.LEFT],
			[Side.RIGHT],
			edges[8],
			[Side.FRONT],
			edges[9],
			corners[6],
			edges[5],
			corners[7],
			edges[6],
			[Side.DOWN],
			edges[7],
			corners[4],
			edges[4],
			corners[5],
		].map<[Side, Color][]>(s => {
			let colors: Color[];
			if(s.length == 3){
				let idx = corners.findIndex(c => arreq(c, s));
				if(idx < 0) console.error("INVALID CORNER INDEX");

				colors = getCorner(idx);
			}else if(s.length == 2){
				let idx = edges.findIndex(e => arreq(e, s));
				if(idx < 0) console.error("INVALID EDGE INDEX");

				colors = getEdge(idx);
			}else{
				colors = s.map(s => sideColors[s]);
			}

			return colors.map((c, i) => [s[i], c]);
		});

		this.root.children = [];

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

					cubie.children.push(...cubeFaces[i].map<[Color, [Vec3, Vec3]]>(([side, color]) => [color, sideInfo[side]]).map(([color, [pos, axis]]) => {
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

	public getGroup(): Group{
		this.update();
		return this.root;
	}
}

export default function Rubiks3D({}){
	const VIEW_SIZE = 800;
	const VIEW_SCALE = 4;

	let canvas = useRef<HTMLCanvasElement>(null);
	let cube = new Cube3D();
	let root = cube.getGroup();

	let tmp = new Group();
	tmp.children.push(root);
	tmp.rotation = qFromAxisRotation({x: 1, y: 0, z: 0}, Math.PI / 4);
	root = tmp;

	let zratio = 2;
	root.position.z = 8;
	root.scale = root.position.z / (zratio * VIEW_SCALE);

	useEffect(() => {
		if(!canvas.current) return;

		canvas.current.width = 800;
		canvas.current.height = canvas.current.width;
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

			ctx.fillStyle = colorToHex(color);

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

	const SIDE_ROTATION_INCICES: Map<Side, [Vec3, number[]]> = new Map([
		[Side.UP,    [{x:  0, y:  1, z:  0}, [ 0,  1,  2,  3,  4,  5,  6,  7,  8].sort().reverse()]],
		[Side.DOWN,  [{x:  0, y: -1, z:  0}, [17, 18, 19, 20, 21, 22, 23, 24, 25].sort().reverse()]],
		[Side.FRONT, [{x:  0, y:  0, z:  1}, [].sort().reverse()]],
		[Side.BACK,  [{x:  0, y:  0, z: -1}, [].sort().reverse()]],
		[Side.LEFT,  [{x: -1, y:  0, z:  0}, [].sort().reverse()]],
		[Side.RIGHT, [{x:  1, y:  0, z:  0}, [].sort().reverse()]],
	]);
	let aqueue = useRef<Animation[]>([]);
	let rotateGroup = useRef<Group>(null);

	const rotate = (turn: Turn) => {
		const [axis, indices] = SIDE_ROTATION_INCICES.get(turn.side)!;
		const cubeGroup = root.children[0];

		const out: Animation = {
			elapsed: 0,
			duration: 100,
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
				for(const i of indices.reverse()){
					cubeGroup.children.splice(i, 0, rotateGroup.current!.children.shift()!);
				}

				cube.cube.turn(turn);
				root.children[0] = cube.getGroup();
			},
		};
		aqueue.current.push(out);
	};

	useEffect(() => {
		const INTERVAL_MS = 10;

		let ani: Animation | undefined;

		let prev = new Date().getTime();
		const handle = setInterval(() => {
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
		}, INTERVAL_MS);

		return () => clearInterval(handle);
	}, []);

	return <canvas ref={canvas}></canvas>;
}
