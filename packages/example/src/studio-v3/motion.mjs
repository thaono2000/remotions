// Shared deterministic frame evaluation: compositor and QA use identical motion.
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export function progress(frame, a) {
	return ease((frame - a.at) / Math.max(1, a.frames));
}
export function actorState(actor, actions, frame) {
	let s = {...actor, opacity: 1, leanDegrees: 0};
	for (const a of actions.filter((a) => a.role === actor.role)) {
		if (a.kind === 'enter' && frame < a.at) {
			s.opacity = 0;
			continue;
		}
		if (frame < a.at) continue;
		const t = progress(frame, a);
		if (a.kind === 'enter') {
			s.x = lerp(a.fromX, actor.x, t);
			s.opacity = t;
		}
		if (a.kind === 'exit') {
			s.x = lerp(a.fromX, a.toX, t);
			s.opacity = 1 - t;
		}
		if (a.kind === 'walk') {
			s.x = lerp(a.fromX, a.toX, t);
			s.ground = lerp(a.fromGround, a.toGround, t);
			s.art =
				frame < a.at + a.frames
					? a.art[Math.floor((frame - a.at) / a.cycleFrames) % a.art.length]
					: a.endArt;
		}
		if (a.kind === 'pose') {
			s.art = a.art;
			const duration = 18,
				pose = a.art.pose ?? '',
				toward = actor.x <= 0.5 ? 1 : -1,
				guarded = /skeptical|surpris|worried/i.test(pose),
				amount = /point/i.test(pose)
					? 3.2
					: /explain/i.test(pose)
						? 2.5
						: guarded
							? 2.8
							: 1.8;
			s.leanDegrees =
				frame < a.at + duration
					? (guarded ? -toward : toward) *
						amount *
						Math.sin(Math.PI * clamp01((frame - a.at) / duration))
					: 0;
		}
		if (a.kind === 'interaction') s.art = a.art;
	}
	return s;
}
// Older timelines store contactX/Y. New and old shots share one source-space point.
export function handPoint(art) {
	return (
		art.grip ??
		(Number.isFinite(art.contactX) && Number.isFinite(art.contactY)
			? {x: art.contactX, y: art.contactY}
			: null)
	);
}
export function actorBox(s) {
	const a = s.art,
		k = (s.height * 1080) / a.visibleHeight,
		anchor = s.flip ? a.width - a.anchorX : a.anchorX;
	const grip = handPoint(a);
	const contact = grip
		? {
				x: s.x * 1920 + ((s.flip ? a.width - grip.x : grip.x) - anchor) * k,
				y: s.ground * 1080 + (grip.y - a.anchorY) * k,
			}
		: null;
	return {
		left: s.x * 1920 - anchor * k,
		top: s.ground * 1080 - a.anchorY * k,
		width: a.width * k,
		height: a.height * k,
		contact,
		visibleLeft:
			s.x * 1920 + ((s.flip ? a.width - a.right : a.left) - anchor) * k,
		visibleRight:
			s.x * 1920 + ((s.flip ? a.width - a.left : a.right) - anchor) * k,
		visibleTop: s.ground * 1080 + (a.top - a.anchorY) * k,
		visibleBottom: s.ground * 1080 + (a.bottom - a.anchorY) * k,
	};
}
export function propState(prop, index, actions, frame, actors = []) {
	let s = {...prop, opacity: frame >= prop.atFrame ? 1 : 0, scale: 1};
	for (const a of actions.filter((a) => a.prop === index)) {
		if (a.kind === 'prop-reveal') {
			const t = progress(frame, a);
			s.opacity = frame < a.at ? 0 : t;
			s.scale = lerp(0.82, 1, t);
		}
		if (
			(a.kind === 'prop-transfer' || a.kind === 'interaction') &&
			frame >= a.at
		) {
			const t = progress(frame, a);
			s.x = lerp(a.fromX, a.toX, t);
			s.y =
				lerp(a.fromY, a.toY, t) -
				(a.kind === 'interaction' ? 0.035 * Math.sin(Math.PI * t) : 0);
		}
	}
	if (prop.heldBy) {
		const actor = actorState(
			actors.find((a) => a.role === prop.heldBy),
			actions,
			frame,
		);
		const {contact} = actorBox(actor);
		s.x = contact.x / 1920 - prop.width / 2;
		s.y = contact.y / 1080 - prop.height / 2;
		s.opacity *= actor.opacity;
		s.scale = 1;
	}
	return s;
}
export function mapOpacity(overlay, index, actions, frame) {
	const a = actions.find((a) => a.kind === 'map-reveal' && a.overlay === index);
	return overlay.opacity * (a ? progress(frame, a) : 1);
}
export function headlineOpacity(actions, frame) {
	const a = actions.find((a) => a.kind === 'headline');
	return a ? progress(frame, a) : 1;
}
export function cameraState(base, actions, frame) {
	let s = {...base};
	for (const a of actions.filter((a) => a.kind === 'reframe'))
		if (frame >= a.at) {
			const t = progress(frame, a);
			s = {
				scale: lerp(a.from.scale, a.to.scale, t),
				x: lerp(a.from.x, a.to.x, t),
				y: lerp(a.from.y, a.to.y, t),
			};
		}
	return s;
}

// Screen-space sizes are shared with the compiler's safe-area checks.
export function panelSize(kind) {
	if (kind === 'flow-map') return {width: 960, height: 600};
	if (kind === 'card') return {width: 500, height: 230};
	return {width: 660, height: 410};
}

// Each item is independently seekable. Nothing runs on the browser clock.
export function panelItemState(action, index, frame) {
	const item = action.items[index];
	if (item.at === undefined) {
		const delay = index * (action.kind === 'data-bars' ? 0.12 : 0.18);
		return {
			amount: clamp01((progress(frame, action) - delay) / (1 - delay)),
			active: false,
		};
	}
	const t = clamp01((frame - item.at) / action.frames);
	const next = action.items[index + 1];
	return {
		amount: 1 - (1 - t) ** 3,
		active: frame >= item.at && (!next || frame < next.at),
	};
}

// Everything on screen that changes with time. The compositor draws from this
// object and never reads the frame itself, so frames with equal states show the
// same picture. Anything new that moves must be added here to be visible at all.
const PANELS = ['data-bars', 'timeline-steps', 'flow-map'];
export function pictureState(beat, frame) {
	const {actions} = beat.motion;
	const visible = (s) => (s.opacity > 0 ? s : null);
	const started = (kinds) =>
		actions.filter((a) => kinds.includes(a.kind) && frame >= a.at);
	return {
		camera: cameraState(beat.camera, actions, frame),
		headline: headlineOpacity(actions, frame),
		overlays: beat.overlays.map((o, i) => mapOpacity(o, i, actions, frame)),
		props: beat.props.map((p, i) =>
			visible(propState(p, i, actions, frame, beat.actors)),
		),
		actors: beat.actors.map((a) => visible(actorState(a, actions, frame))),
		panels: started(PANELS).map((action) => ({
			action,
			opacity: progress(frame, action),
			items: (action.items ?? []).map((item, i) => {
				const state = panelItemState(action, i, frame);
				return action.kind === 'data-bars'
					? {...state, text: barText(item, state.amount)}
					: state;
			}),
		})),
		cards: started(['card']).map((action) => ({
			action,
			opacity: progress(frame, action),
		})),
	};
}

// A silent scene as the drawings it needs: frame N stays for `repeat` frames.
export function pictureRuns(scene) {
	const runs = [];
	let previous;
	for (let frame = 0; frame < scene.duration; frame++) {
		const picture = JSON.stringify(
			scene.beats
				.filter((b) => frame >= b.from && frame < b.from + b.duration)
				.map((b) => [b.id, pictureState(b, frame - b.from)]),
		);
		if (picture === previous) runs[runs.length - 1].repeat++;
		else runs.push({frame, repeat: 1});
		previous = picture;
	}
	return runs;
}

// Opt in only for plain counts. A date, range or formatted rate is a literal.
export function barText(item, amount) {
	return item.countUp && amount < 1
		? String(Math.floor(item.value * amount))
		: item.display;
}
