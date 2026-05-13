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

export const enum Twist{
	CW,  // ClockWise         ( 90 degrees)
	DBL, // DouBLe            (180 degrees)
	CCW, // Counter-ClockWise (270 degrees)
}

export interface Turn{
	side: Side;
	twist: Twist;
};
function turnToNum(turn: Turn): number{
	return turn.side * 3 + turn.twist;
}

export class RubiksCube{
	// both of these mappings use cyclic notation
	private static EDGE_POS_TURN_MAPPINGS: {[key in Side]: number[]} = {
		[Side.UP]:    [ 0,  2,  1,  3],
		[Side.DOWN]:  [ 4,  7,  5,  6],
		[Side.FRONT]: [ 0,  9,  4,  8],
		[Side.BACK]:  [ 1, 10,  5, 11],
		[Side.LEFT]:  [ 2,  8,  6, 10],
		[Side.RIGHT]: [ 3, 11,  7,  9],
	};
	private static CORNER_POS_TURN_MAPPINGS: {[key in Side]: number[]} = {
		[Side.UP]:    [0, 2, 3, 1],
		[Side.DOWN]:  [4, 5, 7, 6],
		[Side.FRONT]: [0, 1, 5, 4],
		[Side.BACK]:  [3, 2, 6, 7],
		[Side.LEFT]:  [0, 4, 6, 2],
		[Side.RIGHT]: [1, 3, 7, 5],
	};

	edgePos: number[] = [...Array(12).keys()];
	edgeOri: number[] = Array(12).fill(0);

	cornerPos: number[] = [...Array(8).keys()];
	cornerOri: number[] = Array(8).fill(0);

	constructor(){
	}

	turn(turn: Turn): RubiksCube{
		for(let i = 0; i < 1 + turn.twist; i++){
			// positions
			applyCyclicTransform(this.edgePos, RubiksCube.EDGE_POS_TURN_MAPPINGS[turn.side]);
			applyCyclicTransform(this.edgeOri, RubiksCube.EDGE_POS_TURN_MAPPINGS[turn.side]);
			applyCyclicTransform(this.cornerPos, RubiksCube.CORNER_POS_TURN_MAPPINGS[turn.side]);
			applyCyclicTransform(this.cornerOri, RubiksCube.CORNER_POS_TURN_MAPPINGS[turn.side]);

			// edge orientation
			if(turn.side == Side.FRONT || turn.side == Side.BACK){
				RubiksCube.EDGE_POS_TURN_MAPPINGS[turn.side].forEach(i => {
					this.edgeOri[i] = (this.edgeOri[i] + 1) %  2;
				});
			}

			// corner orientation
			const ORI_MAP = [
				[0, 2, 1],
				[2, 1, 0],
				[1, 0, 2],
			][Math.floor(turn.side / 2)];
			RubiksCube.CORNER_POS_TURN_MAPPINGS[turn.side].forEach(i => {
				this.cornerOri[i] = ORI_MAP[this.cornerOri[i]];
			});
		}

		return this;
	}
}
