function applyCyclicTransform(array: any[], mapping: number[]){
	const lhs = mapping[0];
	for(let i = 1; i < mapping.length; i++){
		const rhs = mapping[i];

		// swap
		[array[lhs], array[rhs]] = [array[rhs], array[lhs]];
	}
}

export enum Side{
	UP,    DOWN,
	FRONT, BACK,
	LEFT,  RIGHT,
}

export enum Move{
	U, D, F, B, L, R,
	M, E, S,
	x, y, z,
	u, d, f, b, l, r,
}

export const enum Twist{
	CW,  // ClockWise         ( 90 degrees)
	DBL, // DouBLe            (180 degrees)
	CCW, // Counter-ClockWise (270 degrees)
}

export interface Turn{
	move: Move;
	twist: Twist;
};

export class RubiksCube{
	private static TURN_COMPOSITION: Map<Move, Turn[]> = new Map([
		[Move.u, [{move: Move.U, twist: Twist.CW}, {move: Move.E, twist: Twist.CW }]],
		[Move.d, [{move: Move.D, twist: Twist.CW}, {move: Move.E, twist: Twist.CCW}]],
		[Move.f, [{move: Move.F, twist: Twist.CW}, {move: Move.S, twist: Twist.CW }]],
		[Move.b, [{move: Move.B, twist: Twist.CW}, {move: Move.S, twist: Twist.CCW}]],
		[Move.l, [{move: Move.L, twist: Twist.CW}, {move: Move.M, twist: Twist.CW }]],
		[Move.r, [{move: Move.R, twist: Twist.CW}, {move: Move.M, twist: Twist.CCW}]],

		[Move.x, [{move: Move.r, twist: Twist.CW}, {move: Move.L, twist: Twist.CCW}]],
		[Move.y, [{move: Move.u, twist: Twist.CW}, {move: Move.D, twist: Twist.CCW}]],
		[Move.z, [{move: Move.f, twist: Twist.CW}, {move: Move.B, twist: Twist.CCW}]],
	]);

	// all of these mappings use cyclic notation
	private static CENTER_POS_TURN_MAPPINGS: Map<Move, number[]> = new Map([
		[Move.M, [1, 3, 0, 2]],
		[Move.E, [3, 5, 2, 4]],
		[Move.S, [0, 5, 1, 4]],
	]);
	private static EDGE_POS_TURN_MAPPINGS: Map<Move, number[]> = new Map([
		[Move.U, [ 0,  2,  1,  3]],
		[Move.D, [ 4,  7,  5,  6]],
		[Move.F, [ 0,  9,  4,  8]],
		[Move.B, [ 1, 10,  5, 11]],
		[Move.L, [ 2,  8,  6, 10]],
		[Move.R, [ 3, 11,  7,  9]],

		[Move.M, [ 0,  4,  5,  1]],
		[Move.E, [ 9,  8, 10, 11]],
		[Move.S, [ 2,  3,  7,  6]],
	]);
	private static CORNER_POS_TURN_MAPPINGS: Map<Move, number[]> = new Map([
		[Move.U, [0, 2, 3, 1]],
		[Move.D, [4, 5, 7, 6]],
		[Move.F, [0, 1, 5, 4]],
		[Move.B, [3, 2, 6, 7]],
		[Move.L, [0, 4, 6, 2]],
		[Move.R, [1, 3, 7, 5]],
	]);

	centers: number[] = [...Array(6).keys()];

	edgePos: number[] = [...Array(12).keys()];
	edgeOri: number[] = Array(12).fill(0);

	cornerPos: number[] = [...Array(8).keys()];
	cornerOri: number[] = Array(8).fill(0);

	constructor(){
	}

	clone(): RubiksCube{
		let out = new RubiksCube();

		out.centers = this.centers.slice();
		out.edgePos = this.edgePos.slice();
		out.edgeOri = this.edgeOri.slice();
		out.cornerPos = this.cornerPos.slice();
		out.cornerOri = this.cornerOri.slice();

		return out;
	}

	turn(turn: Turn): RubiksCube{
		for(let i = 0; i < 1 + turn.twist; i++){
			if(RubiksCube.TURN_COMPOSITION.has(turn.move)){
				RubiksCube.TURN_COMPOSITION.get(turn.move)!.forEach(t => this.turn(t));
				continue;
			}

			if(RubiksCube.CENTER_POS_TURN_MAPPINGS.has(turn.move)){
				applyCyclicTransform(this.centers, RubiksCube.CENTER_POS_TURN_MAPPINGS.get(turn.move)!);
			}
			if(RubiksCube.EDGE_POS_TURN_MAPPINGS.has(turn.move)){
				applyCyclicTransform(this.edgePos, RubiksCube.EDGE_POS_TURN_MAPPINGS.get(turn.move)!);
				applyCyclicTransform(this.edgeOri, RubiksCube.EDGE_POS_TURN_MAPPINGS.get(turn.move)!);

				// orientation
				if(turn.move == Move.F || turn.move == Move.B || turn.move == Move.S || turn.move == Move.E || turn.move == Move.M){
					RubiksCube.EDGE_POS_TURN_MAPPINGS.get(turn.move)!.forEach(i => {
						this.edgeOri[i] = (this.edgeOri[i] + 1) %  2;
					});
				}
			}
			if(RubiksCube.CORNER_POS_TURN_MAPPINGS.has(turn.move)){
				applyCyclicTransform(this.cornerPos, RubiksCube.CORNER_POS_TURN_MAPPINGS.get(turn.move)!);
				applyCyclicTransform(this.cornerOri, RubiksCube.CORNER_POS_TURN_MAPPINGS.get(turn.move)!);

				// orientation
				const ORI_MAP = [
					[0, 2, 1],
					[2, 1, 0],
					[1, 0, 2],
				][Math.floor(turn.move / 2)];
				RubiksCube.CORNER_POS_TURN_MAPPINGS.get(turn.move)!.forEach(i => {
					this.cornerOri[i] = ORI_MAP[this.cornerOri[i]];
				});
			}
		}

		return this;
	}

	static parse(turns: string): Turn[]{
		const FACES: {[key: string]: Move} = {
			"U": Move.U,
			"D": Move.D,
			"F": Move.F,
			"B": Move.B,
			"L": Move.L,
			"R": Move.R,
			"M": Move.M,
			"E": Move.E,
			"S": Move.S,
			"x": Move.x,
			"y": Move.y,
			"z": Move.z,
			"u": Move.u,
			"d": Move.d,
			"f": Move.f,
			"b": Move.b,
			"l": Move.l,
			"r": Move.r,
		};
		const DIRS: {[key: string]: Twist} = {
			"": Twist.CW,
			"2": Twist.DBL,
			"'": Twist.CCW,
		};

		return turns.trim().replace(/\s+/g, " ").split(" ").map(turn => ({move: FACES[turn.charAt(0)], twist: DIRS[turn.charAt(1)]}));
	}

	parse(turns: string): RubiksCube{
		for(const turn of RubiksCube.parse(turns)){
			this.turn(turn);
		}

		return this;
	}
}
