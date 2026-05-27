import { RubiksCube, type Turn } from "./cube";

export const OLL: Turn[][] = [
	// cross
	"R U2 R2 U' R2 U' R2 U2 R",
	"R' U' R U' R' U R U' R' U2 R",
	"R U R' U R U2 R'", // sune
	"R' U' R U' R' U2 R", // anit-sune
	"r U R' U' r' F R F'",
	"F' r U R' U' r' F R",
	"R2 D R' U2 R D' R' U2 R'",

	// line
	"F R U R' U' F'",
	"R U R' U' R' F R F'",
	"R U R' U' M' U R U' r'",
	"R' F R U R' U' F' U R",
	"L F' L' U' L U F U' L'",
	"R' F R U R' F' R F U' F'",
	"L F' L' U' L F L' F' U F",
	"r U M U R' U' r U' r'",
	"l' U' M U' L U l' U l",
	"R U R2 U' R' F R U R U' F'",
	"R' U' R' F R F' U R",
	"F R U R' U' F' r U R' U' r' F R F'",
	"f R U R' U' R U R' U' f'",
	"R U R' U R d' R U' R' F'",
	"R' U2 R2 U R' U R U2 B' R' B",

	// hook
	"F U R U' R' F'",
	"F' U' L' U L F",
	"R' U' F U R U' R' F' R",
	"L U F' U' L' U r U r'",
	"M U M' U2 M U M'",
	"r U2 R' U' R U' r'",
	"r' U2 R U R' U r",
	"F R U' R' U' R U R' F'",
	"R U2 R2 F R F' R U2 R'",
	"r U R' U R U2 r'",
	"r' U' R U' R' U2 r",
	"F R U R' U' F' U F R U R' U' F'",
	"F' L' U' L U F U F R U R' U' F'",
	"F R U R' U' R U R' U' F'",
	"F' L' U' L U L' U' L U F",
	"l' U' L U' L' U L U' L' U2 l",
	"r U R' U R U' R' U R U2 r'",
	"R' F R' F' R2 U2 B' R B R'",
	"R' F R2 B' R2 F' R2 B R'",
	"F U F' R' F R U' R' F' R",
	"F' U' F L F' L' U L F L'",
	"R' F R F' R' F R F' R U R' U' R U R'",
	"R2 U R' B' R U' R2 U R B R'",
	"R U' R' U2 R U B U' B' U' R'",
	"R U R' U' R U' R' F' U' F R U R'",
	"R U R' U R U' R' U' R' F R F'",
	"L' U' L U' L' U L U L F' L' F",

	// dot
	"M U R U R' U' M2 U R U' r'",
	"l F U F' U' l' F R U R' U' F'",
	"f R U R' U' f' U' F R U R' U' F'",
	"F R U R' U' S R U R' U' f'",
	"R U R' U R' F R F' U2 R' F R F'",
	"M U R U R' U' M' R' F R F'",
	"R U2 R2 F R F' U2 R' F R F'",
	"F R U R' U F' U2 F' r U r'",

].map(RubiksCube.parseTurns);

export const PLL: Turn[][] = [
	"x' R U' R' D R U R' D' R U R' D R U' R' D' x",   // E-Perm
	"R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", // F-Perm
	"M2 U M2 U U M2 U M2",                            // H-Perm
	"R U R' U' R' F R2 U' R' U' R U R' F'",           // T-Perm
	"R U' R U R' D R D' R D U' R2 U R2 D' R2",        // V-Perm
	"F R U' R' U' R U R' F' R U R' U' R' F R F'",     // Y-Perm
	"M2 U M2 U M' U2 M2 U2 M'",                       // Z-Perm

	// A-Perms
	"R' F R' B2 R F' R' B2 R2",
	"R2 B2 R F R' B2 R F' R",

	// G-Perms
	"F' U' F R2 u R' U R U' R u' R2",
	"R2 u R' U R' U' R u' R2 F' U F",
	"F U F' L2 u' L U' L' U L' u L2",
	"R2 u' R U' R U R' u R2 B U' B'",

	// J-Perms
	"R U R' F' R U R' U' R' F R2 U' R'",
	"R' U L' U2 R U' R' U2 R L",

	// N-Perms
	"R' U L' U2 R U' L R' U L' U2 R U' L",
	"L U' R U2 L' U R' L U' R U2 L' U R'",

	// R-Perms
	"R' U2 R U2 R' F R U R' U' R' F' R2",
	"R U' R' U' R U R D R' U' R D' R' U2 R'",

	// U-Perms
	"R2 U R U R' U' R' U' R' U R'",
	"R U' R U R U R U' R' U' R2",
].map(RubiksCube.parseTurns);
