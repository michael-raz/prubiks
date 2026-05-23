import { useState } from "react";

import "./index.css";
import { Rubiks2D, Rubiks3D, RubiksAnimation, RubiksInput } from "./render";
import { RubiksCube } from "./cube";

function AlgDisplay({turns}: {turns: string}){
	let init = new RubiksCube().turn("z2").turn(RubiksCube.reverseTurns(turns));

	let [show, setShow] = useState(false);
	let [x, setX] = useState(0);
	let [y, setY] = useState(0);

	let hoverProps: React.HTMLProps<HTMLCanvasElement> = {
		onMouseEnter: () => setShow(true),
		onMouseLeave: () => setShow(false),
		onMouseMove: ev => {
			setX(ev.clientX);
			setY(ev.clientY);
		},
	}

	return (
		<div className="alg-display">
			<Rubiks2D cube={init} other={{...hoverProps}}/>
			<p>{turns}</p>
			{show && <RubiksAnimation other={{
				style: {position: "absolute", left: `${x}px`, top: `${y}px`, pointerEvents: "none"},
			}} cube={init} turns={turns}/>}
		</div>
	);
}

export function Root(){
	let [show, setShow] = useState(false);
	let [x, setX] = useState(0);
	let [y, setY] = useState(0);

	return (
		<main>
			<AlgDisplay turns={"R U R' U R U2 R'"}/>
			<AlgDisplay turns={"F U R U' R' F'"}/>
			<AlgDisplay turns={"F R U' R' U' R U R' F' R U R' U' R' F R F'"}/>
		</main>
	);
}
