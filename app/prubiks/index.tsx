import { useEffect, useState } from "react";

import "./index.css";
import { Rubiks2D, Rubiks2DOLL, Rubiks2DPLL, Rubiks3D, RubiksAnimation, RubiksInput } from "./render";
import { RubiksCube, Move, type Turn, Twist } from "./cube";
import { OLL, PLL } from "./algs";

export function VirtCube({}){
	let [turns, setTurns] = useState("");

	useEffect(() => {
		const listener = (ev: KeyboardEvent) => {
			if(ev.code === "Space"){
				turns = "";
				setTurns(turns);
			}
		};
		document.addEventListener("keydown", listener);

		return () => document.removeEventListener("keydown", listener);
	}, []);

	return (
		<div>
			<div style={{
					display: "flex",
					justifyContent: "space-around",
				}}>
				<RubiksInput size={800} onTurn={(turn: Turn) => {
					turns = (turns + " " + RubiksCube.turnsToString([turn])).trim();
					setTurns(turns);
				}}/>
			</div>
			<div style={{
					color: "black",
					fontSize: "20pt",
					display: "flex",
					justifyContent: "space-around",
				}}>
				{turns}
			</div>
		</div>
	);
}

enum AlgView{
	Default,
	OLL,
	PLL,
}

function AlgDisplay({turns, view: rawView}: {turns: string, view?: AlgView}){
	const view = rawView ?? AlgView.Default;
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

	const props = {
		size: 200,
		cube: init,
		other: {...hoverProps},
	}

	return (
		<div className="alg-display">
			{view == AlgView.Default && <Rubiks2D    {...props}/>}
			{view == AlgView.OLL     && <Rubiks2DOLL {...props}/>}
			{view == AlgView.PLL     && <Rubiks2DPLL {...props}/>}
			{show && <div
				style={{
					position: "absolute", left: `${x - 4}px`, top: `${y - 6}px`, pointerEvents: "none",
				}}>

				<RubiksAnimation size={200} cube={init} turns={turns}/>
				<p style={{"color": "white"}}>{turns}</p>
			</div>}
		</div>
	);
}

export function Root(){
	let [show, setShow] = useState(false);
	let [x, setX] = useState(0);
	let [y, setY] = useState(0);

	return (
		<main style={{
			display: "flex",
			flexWrap: "wrap",
		}}>
			{OLL.map((alg, i) => <AlgDisplay view={AlgView.OLL} key={i} turns={RubiksCube.turnsToString(alg)}/>)}
			{PLL.map((alg, i) => <AlgDisplay view={AlgView.PLL} key={i} turns={RubiksCube.turnsToString(alg)}/>)}
		</main>
	);
}
