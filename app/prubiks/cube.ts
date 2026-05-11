const enum Side{
	UP,    DOWN,
	FRONT, BACK,
	LEFT,  RIGHT,
}

class RubiksCube{
	edges: [Side, Side][];
	corners: [Side, Side, Side][];

	constructor(){
		this.edges = [];
		// NOTE: this edge initialization can be done more mathematically,
		//       but will be a lot less elegant than the corner's initialization
		for(let e1 = 0; e1 < 4; e1++){
			for(let e2 = e1 + 2; e2 < 6; e2++){
				this.edges.push([e1 as Side, e2 as Side]);
			}
		}

		this.corners = [];
		for(let i = 0; i < 8; i++){
			let c1 = (Math.floor(i / 4) % 2) as Side;
			let c2 = (Math.floor(i / 2) % 2 + 2) as Side;
			let c3 = (i % 2 + 4) as Side;
			this.corners.push([c1, c2, c3]);
		}
	}
}
