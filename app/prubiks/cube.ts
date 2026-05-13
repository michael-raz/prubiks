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
	CCW, // Counter-ClockWise (270 degrees)
	DBL, // DouBLe            (180 degrees)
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
	private static EDGE_POS_TURN_MAPPINGS: number[][] = [];
	private static CORNER_POS_TURN_MAPPINGS: number[][] = [];

	edgePos: number[] = [...Array(12).keys()];
	edgeOri: number[] = Array(12).fill(0);

	cornerPos: number[] = [...Array(8).keys()];
	cornerOri: number[] = Array(8).fill(0);

	constructor(){
	}

	turn(turn: Turn): RubiksCube{
		const idx = turnToNum(turn);

		// positions
		applyCyclicTransform(this.edgePos, RubiksCube.EDGE_POS_TURN_MAPPINGS[idx]);
		applyCyclicTransform(this.cornerPos, RubiksCube.CORNER_POS_TURN_MAPPINGS[idx]);

		// edge orientation
		if(turn.side == Side.FRONT || turn.side == Side.BACK){
			RubiksCube.EDGE_POS_TURN_MAPPINGS[idx].forEach(i => {
				this.edgeOri[i] = (this.edgeOri[i] + 1) %  2;
			});
		}

		// corner orientation
		const ORI_MAP = [
			[0, 1, 2],
			[2, 1, 0],
			[1, 0, 2],
		][Math.floor(turn.side / 2)];
		RubiksCube.CORNER_POS_TURN_MAPPINGS[idx].forEach(i => {
			this.cornerOri[i] = ORI_MAP[this.cornerOri[i]];
		});

		return this;
	}
}
