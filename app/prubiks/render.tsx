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

function foo(){
	const SCALE = 0.85;
	const SQUARE = [
		{x: -1, y: -1, z: 0}, {x:  1, y: -1, z: 0},
		{x:  1, y:  1, z: 0}, {x: -1, y:  1, z: 0},
	].map(({x, y, z}) => ({x: x * SCALE, y: y * SCALE, z: z * SCALE}));

	const sides: Map<Side, [Color, Vec3, Vec3]> = new Map([
		[Side.UP,    [COLORS.WHITE,  {x:  0, y: -1, z:  0}, {x: 1, y: 0, z: 0}]],
		[Side.DOWN,  [COLORS.YELLOW, {x:  0, y:  1, z:  0}, {x: 1, y: 0, z: 0}]],
		[Side.FRONT, [COLORS.GREEN,  {x:  0, y:  0, z: -1}, {x: 0, y: 0, z: 1}]],
		[Side.BACK,  [COLORS.BLUE,   {x:  0, y:  0, z:  1}, {x: 0, y: 0, z: 1}]],
		[Side.LEFT,  [COLORS.ORANGE, {x: -1, y:  0, z:  0}, {x: 0, y: 1, z: 0}]],
		[Side.RIGHT, [COLORS.RED,    {x:  1, y:  0, z:  0}, {x: 0, y: 1, z: 0}]],
	]);

	const cube = [
		[Side.UP, Side.BACK, Side.LEFT],
		[Side.UP, Side.BACK],
		[Side.UP, Side.BACK, Side.RIGHT],

		[Side.UP, Side.LEFT],
		[Side.UP],
		[Side.UP, Side.RIGHT],

		[Side.UP, Side.FRONT, Side.LEFT],
		[Side.UP, Side.FRONT],
		[Side.UP, Side.FRONT, Side.RIGHT],

		[Side.BACK, Side.LEFT],
		[Side.BACK],
		[Side.BACK, Side.RIGHT],

		[Side.LEFT],
		[Side.RIGHT],

		[Side.FRONT, Side.LEFT],
		[Side.FRONT],
		[Side.FRONT, Side.RIGHT],

		[Side.DOWN, Side.BACK, Side.LEFT],
		[Side.DOWN, Side.BACK],
		[Side.DOWN, Side.BACK, Side.RIGHT],

		[Side.DOWN, Side.LEFT],
		[Side.DOWN],
		[Side.DOWN, Side.RIGHT],

		[Side.DOWN, Side.FRONT, Side.LEFT],
		[Side.DOWN, Side.FRONT],
		[Side.DOWN, Side.FRONT, Side.RIGHT],
	];

	let root = new Group();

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

				cubie.children.push(...cube[i].map(s => sides.get(s)!).map(([color, pos, axis]) => {
					let tmp = new Group();
					tmp.points = [[color, SQUARE]];
					tmp.position = pos;
					tmp.rotation = qFromAxisRotation(axis, -Math.PI / 2);

					return tmp;
				}));
				root.children.push(cubie);

				i++;
			}
		}
	}

	return root;
}

export default function Rubiks3D({}){
	const VIEW_SIZE = 800;
	const VIEW_SCALE = 4;

	let canvas = useRef<HTMLCanvasElement>(null);
	let root = foo();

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

	useEffect(() => {
		if(!canvas.current) return;

		canvas.current.width = 800;
		canvas.current.height = canvas.current.width;

		let tmp = new Group();
		tmp.children.push(root);
		root = tmp;

		let zratio = 2;
		root.position.z = 8;
		root.scale = root.position.z / (zratio * VIEW_SCALE);

	}, [canvas]);

	useEffect(() => {
		let rot = 0;
		const RATE = 10;
		const RPS = 1 / 8;
		const handle = setInterval(() => {
			root.children[0].rotation = qFromAxisRotation({x: 1, y: 0, z: 0}, Math.PI / 4);
			root.children[0].rotation = qMul(root.children[0].rotation, qFromAxisRotation({x: 0, y: 0, z: -1}, Math.PI / 4));
			root.children[0].rotation = qMul(root.children[0].rotation, qFromAxisRotation({x: 1, y: -1, z: 1}, rot));

			rot += RPS / RATE;
			render();
		}, RATE);

		return () => clearInterval(handle);
	}, []);

	return <canvas ref={canvas}></canvas>;
}
