export function clamp01(x: number): number;
export function ease(x: number): number;
export function lerp(a: number, b: number, t: number): number;
export function progress(frame: number, a: any): number;
export function actorState(actor: any, actions: any[], frame: number): any;
export function handPoint(
	art: any,
	side?: string,
): {x: number; y: number} | null;
export function handAt(s: any, side?: string): {x: number; y: number} | null;
export function actorBox(
	s: any,
	side?: string,
): {
	left: number;
	top: number;
	width: number;
	height: number;
	visibleLeft: number;
	visibleRight: number;
	visibleTop: number;
	visibleBottom: number;
	contact: {x: number; y: number} | null;
};
export function propState(
	prop: any,
	index: number,
	actions: any[],
	frame: number,
	actors?: any[],
): any;
export function mapOpacity(o: any, i: number, a: any[], f: number): number;
export function headlineOpacity(a: any[], f: number): number;
export function titleState(
	title: string,
	a: any[],
	f: number,
): {text: string; opacity: number};
export function cameraState(
	base: any,
	a: any[],
	f: number,
): {scale: number; x: number; y: number; tilt?: number};
export type Light = {mood: string; opacity: number};
export function lightState(a: any[], f: number): Light[] | null;
export function panelSize(kind: string): {width: number; height: number};
export function panelItemState(
	action: any,
	index: number,
	frame: number,
): {amount: number; active: boolean};
export function barText(
	item: {countUp?: boolean; value?: number; display?: string},
	amount: number,
): string | undefined;
export type Shown = {opacity: number};
export type PanelState = Shown & {
	action: any;
	items: {amount: number; active: boolean; text?: string}[];
};
export type PictureState = {
	camera: {scale: number; x: number; y: number; tilt?: number};
	light?: Light[];
	marker?: {index: number; count: number};
	title: {text: string; opacity: number};
	overlays: number[];
	props: (any | null)[];
	actors: (any | null)[];
	panels: PanelState[];
	cards: (Shown & {action: any})[];
};
export function pictureState(beat: any, frame: number): PictureState;
export function pictureRuns(scene: any): {frame: number; repeat: number}[];
