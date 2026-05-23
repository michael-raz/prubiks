export interface Color{
	r: number,
	g: number,
	b: number,
}

export function colorToHex(color: Color): string{
	return "#" +
		Math.floor(color.r * 255).toString(16).padStart(2, "0") +
		Math.floor(color.g * 255).toString(16).padStart(2, "0") +
		Math.floor(color.b * 255).toString(16).padStart(2, "0");
}

// min <= randInt(min, max) < max
export function randint(min: number, max: number): number{
	return Math.floor(Math.random() * (max - min)) + min;
}

export class BijMap<T, U>{
	private left:  Map<T, U> = new Map();
	private right: Map<U, T> = new Map();

	constructor(data: [T, U][]){
		for(const [lhs, rhs] of data){
			this.left.set(lhs, rhs);
			this.right.set(rhs, lhs);
		}
	}

	getLeft(key: T): U{
		console.assert(this.left.has(key));
		return this.left.get(key)!;
	}
	getRight(key: U): T{
		console.assert(this.right.has(key));
		return this.right.get(key)!;
	}
}
