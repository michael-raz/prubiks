import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";

import Home from "./routes/home";
import Cube from "./routes/cube";

if(window.location.pathname == "/"){
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Home/>
		</StrictMode>
	)
} else if(window.location.pathname == "/virtual"){
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Cube/>
		</StrictMode>
	)
} else {
	window.location.replace("/");
}
