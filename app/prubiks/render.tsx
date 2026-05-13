import { useEffect, useRef } from "react";

import RubiksCube from "./cube";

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

function foo(){
	const SCALE = 0.8;
	const SQUARE = [
		{x: -1, y: -1, z: 0}, {x:  1, y: -1, z: 0},
		{x:  1, y:  1, z: 0}, {x: -1, y:  1, z: 0},
	].map(({x, y, z}) => ({x: x * SCALE, y: y * SCALE, z: z * SCALE}));

	let top = new Group();
	top.points = [[{r: 1, g: 1, b: 1}, SQUARE]];
	top.position = {x: 0, y: -1, z: 0};
	top.rotation = qFromAxisRotation({x: 1, y: 0, z: 0}, -Math.PI / 2);

	let bottom = new Group();
	bottom.points = [[{r: 1, g: 1, b: 0}, SQUARE]];
	bottom.position = {x: 0, y: 1, z: 0};
	bottom.rotation = qFromAxisRotation({x: 1, y: 0, z: 0}, -Math.PI / 2);

	let front = new Group();
	front.points = [[{r: 0, g: 1, b: 0}, SQUARE]];
	front.position = {x: 0, y: 0, z: -1};

	let back = new Group();
	back.points = [[{r: 0, g: 0, b: 1}, SQUARE]];
	back.position = {x: 0, y: 0, z: 1};

	let left = new Group();
	left.points = [[{r: 1, g: 0.5, b: 0}, SQUARE]];
	left.position = {x: -1, y: 0, z: 0};
	left.rotation = qFromAxisRotation({x: 0, y: 1, z: 0}, -Math.PI / 2);

	let right = new Group();
	right.points = [[{r: 1, g: 0, b: 0}, SQUARE]];
	right.position = {x: 1, y: 0, z: 0};
	right.rotation = qFromAxisRotation({x: 0, y: 1, z: 0}, -Math.PI / 2);

	let cubie = new Group();
	cubie.children.push(top);
	cubie.children.push(bottom);
	cubie.children.push(front);
	cubie.children.push(back);
	cubie.children.push(left);
	cubie.children.push(right);
	cubie.scale = 0.5;

	let root = new Group();
	root.scale = 128;
	root.children.push(cubie);

	return root;
}

export default function Rubiks3D({}){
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
		for(const [color, square] of points){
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

		canvas.current.width = 200;
		canvas.current.height = canvas.current.width;

		root.position.x = canvas.current.width / 2;
		root.position.y = canvas.current.height / 2;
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
