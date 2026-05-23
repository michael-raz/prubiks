import { type Color, colorToHex } from "./util";

export interface Vec2{
	x: number;
	y: number;
};
export interface Vec3{
	x: number;
	y: number;
	z: number;
};
export interface Quat{
	x: number;
	y: number;
	z: number;
	w: number;
};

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
export function qFromAxisRotation(axis: Vec3, rotation: number): Quat{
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

export function applyRotation(point: Quat, q: Quat): Quat{
	return qMul(qMul(q, point), qInv(q));
}

export function drawPoints(ctx: CanvasRenderingContext2D, points: Vec2[], color: string){
	ctx.fillStyle = color;

	ctx.beginPath();
	ctx.moveTo(points[0].x, points[0].y);
	for(const p of points.slice(1)){
		ctx.lineTo(p.x, p.y);
	}

	ctx.fill();
	ctx.lineTo(points[0].x, points[0].y);
	ctx.stroke();
}

export class Obj3{
	public points: [string, Vec3[]][] = [];
	public children: Obj3[] = [];

	public position: Vec3 = {x: 0, y: 0, z: 0};
	public scale: number = 1.0;
	public rotation: Quat = {x: 0, y: 0, z: 0, w: 1};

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
