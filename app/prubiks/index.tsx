import { useState } from "react";

import "./index.css";
import { Rubiks2D, Rubiks3D, RubiksAnimation, RubiksInput } from "./render";
import { RubiksCube, Move, type Turn, Twist } from "./cube";
import { shuffle } from "./util";

export function VirtCube({}){
	return (
		<div style={{
				display: "flex",
				justifyContent: "space-around",
			}}>
			<RubiksInput size={800}/>
		</div>
	);
}

function AlgDisplay({turns}: {turns: string}){
	let init = new RubiksCube().turn("z2").turn(RubiksCube.reverseTurns(turns));

	let [show, setShow] = useState(false);
	let [x, setX] = useState(0);
	let [y, setY] = useState(0);

	let hoverProps: React.HTMLProps<HTMLCanvasElement> = {
		onMouseEnter: () => setShow(true),
		onMouseLeave: () => setShow(false),
		onMouseMove: ev => {
			setX(ev.pageX);
			setY(ev.pageY);
		},
	}

	return (
		<div className="alg-display">
			<Rubiks2D size={200} cube={init} other={{...hoverProps}}/>
			<p>{turns}</p>
			{show && <div
				style={{
					position: "absolute", left: `${x - 4}px`, top: `${y - 6}px`, pointerEvents: "none",
				}}>

				<RubiksAnimation size={200} cube={init} turns={turns}/>
				<p>{turns}</p>
			</div>}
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
