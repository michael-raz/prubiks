import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";

import Home from "./routes/home";
import Cube from "./routes/cube";

const BASE = "/prubiks/";

let path = window.location.pathname;
if(!path.endsWith("/")){
	path += "/";
}

if(path == BASE){
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Home/>
		</StrictMode>
	)
} else if(path == BASE + "virtual/"){
	createRoot(document.getElementById("root")!).render(
		<StrictMode>
			<Cube/>
		</StrictMode>
	)
} else {
	window.location.replace(BASE);
}
