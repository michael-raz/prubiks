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
	// both of these mappings use cyclic notation
	private static EDGE_POS_TURN_MAPPINGS: Map<Move, number[]> = new Map([
		[Move.U, [ 0,  2,  1,  3]],
		[Move.D, [ 4,  7,  5,  6]],
		[Move.F, [ 0,  9,  4,  8]],
		[Move.B, [ 1, 10,  5, 11]],
		[Move.L, [ 2,  8,  6, 10]],
		[Move.R, [ 3, 11,  7,  9]],
	]);
	private static CORNER_POS_TURN_MAPPINGS: Map<Move, number[]> = new Map([
		[Move.U, [0, 2, 3, 1]],
		[Move.D, [4, 5, 7, 6]],
		[Move.F, [0, 1, 5, 4]],
		[Move.B, [3, 2, 6, 7]],
		[Move.L, [0, 4, 6, 2]],
		[Move.R, [1, 3, 7, 5]],
	]);

	edgePos: number[] = [...Array(12).keys()];
	edgeOri: number[] = Array(12).fill(0);

	cornerPos: number[] = [...Array(8).keys()];
	cornerOri: number[] = Array(8).fill(0);

	constructor(){
	}

	turn(turn: Turn): RubiksCube{
		for(let i = 0; i < 1 + turn.twist; i++){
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
}
