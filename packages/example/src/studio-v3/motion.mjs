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
			// On a stage a person can turn around with a new pose.
			if (a.flip !== undefined) s.flip = a.flip;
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
// A pose can have two measured hands; `side` is left or right as seen on screen.
export function handPoint(art, side) {
	return (
		(art.hands ?? []).find((h) => !side || h.side === side) ??
		art.grip ??
		(Number.isFinite(art.contactX) && Number.isFinite(art.contactY)
			? {x: art.contactX, y: art.contactY}
			: null)
	);
}
const rotate = ({x, y}, degrees) => {
	const r = (degrees * Math.PI) / 180;
	return {
		x: x * Math.cos(r) - y * Math.sin(r),
		y: x * Math.sin(r) + y * Math.cos(r),
	};
};
export function actorBox(s, side) {
	const a = s.art,
		k = (s.height * 1080) / a.visibleHeight,
		anchor = s.flip ? a.width - a.anchorX : a.anchorX;
	const grip = handPoint(a, side);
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
// A hand of a body that leans around its feet.
export function handAt(s, side) {
	const {contact} = actorBox(s, side);
	if (!contact) return null;
	const foot = {x: s.x * 1920, y: s.ground * 1080};
	const turned = rotate(
		{x: contact.x - foot.x, y: contact.y - foot.y},
		s.leanDegrees ?? 0,
	);
	return {x: foot.x + turned.x, y: foot.y + turned.y};
}

// Objects of a stage. `base` is the middle of the lower edge of what is seen, in
// pixels. A look is a drawing with its own size; `hold` is the point that lies in
// the hand, as a fraction of what is seen.
function baseOf(prop, look, place, actions, frame, actors) {
	if (!place.role)
		return {
			x: place.x * 1920,
			y: place.floor * 1080,
			angle: 0,
			opacity: 1,
			depth: place.floor,
		};
	const actor = actorState(
		actors.find((a) => a.role === place.role),
		actions,
		frame,
	);
	const hand = handAt(actor, place.hand),
		angle = actor.leanDegrees;
	// Once the object is hidden, the person may take a pose without that hand.
	// A visible object without a hand is refused before anything is drawn.
	if (!hand)
		return {
			x: actor.x * 1920,
			y: actor.ground * 1080,
			angle: 0,
			opacity: 0,
			depth: actor.ground,
		};
	const offset = rotate(
		{
			x: (0.5 - prop.hold.x) * look.seen.width,
			y: (1 - prop.hold.y) * look.seen.height,
		},
		angle,
	);
	return {
		x: hand.x + offset.x,
		y: hand.y + offset.y,
		angle,
		opacity: actor.opacity,
		depth: actor.ground,
	};
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const wordsOf = (text, value = 1) => ({
	shift: 0,
	heading: value,
	big: value,
	lines: (text?.lines ?? []).map(() => value),
	marks: (text?.lines ?? []).map(() => value),
});
const ticked = (line) => line.mark === 'check' || line.mark === 'cross';
// The words of a look that goes and of the one that comes. Old words are gone
// before new ones appear, so they never lie on top of each other. What both
// have in common stays still, or glides where the text stands in the middle.
function exchangeWords(from, to, t) {
	const a = from.text,
		b = to.text,
		out = wordsOf(a, 1),
		into = wordsOf(b, 0);
	const comparable =
		a &&
		b &&
		a.size === b.size &&
		from.path === to.path &&
		same(from.image, to.image) &&
		same(from.area, to.area) &&
		Boolean(a.bigRows) === Boolean(b.bigRows);
	// `stays` and `marked` are the parts that the new text takes over as they are.
	const stays = {heading: false, big: false, lines: 0},
		marked = [];
	let still = comparable && same(a.headingRows, b.headingRows);
	stays.heading = still && Boolean(b.headingRows);
	// The tone colours only the big words.
	still =
		still && same(a.bigRows, b.bigRows) && (!b.bigRows || a.tone === b.tone);
	stays.big = still && Boolean(b.bigRows);
	for (const [i, line] of (still ? (b.lines ?? []) : []).entries()) {
		const old = a.lines?.[i];
		if (
			!old ||
			!same(old.rows, line.rows) ||
			Boolean(old.mark) !== Boolean(line.mark)
		)
			break;
		stays.lines++;
		marked.push(old.mark === line.mark);
	}
	const leaving =
		(a?.headingRows && !stays.heading) ||
		(a?.bigRows && !stays.big) ||
		(a?.lines ?? []).some(
			(l, i) => i >= stays.lines || (!marked[i] && ticked(l)),
		);
	const go = 1 - clamp01(t * 2.5),
		come = leaving ? clamp01(t * 2.5 - 1) : clamp01(t * 2);
	for (const k of ['heading', 'big']) {
		out[k] = stays[k] || !a?.[k + 'Rows'] ? 0 : go;
		into[k] = stays[k] ? 1 : come;
	}
	out.lines = out.lines.map((_, i) => (i < stays.lines ? 0 : go));
	into.lines = into.lines.map((_, i) => (i < stays.lines ? 1 : come));
	out.marks = out.marks.map((_, i) =>
		marked[i] || !ticked(a.lines[i]) ? 0 : go,
	);
	into.marks = into.marks.map((_, i) => (marked[i] ? 1 : come));
	if (b?.bigRows && (stays.heading || stays.big)) {
		const rise = (b.height - a.height) / 2;
		into.shift = rise * (1 - t);
		out.shift = -rise * t;
	}
	return [out, into];
}
function stagePropState(prop, index, actions, frame, actors) {
	let look = prop.look,
		looks = [{look, opacity: 1, words: wordsOf(look.text)}],
		place = prop.place,
		opacity = prop.hidden ? 0 : 1,
		tag = prop.tag ? {...prop.tag, opacity: 1, scale: 1} : null,
		move = null;
	for (const a of actions) {
		if (a.prop !== index || frame < a.at) continue;
		const t = progress(frame, a);
		if (a.kind === 'prop-reveal') {
			opacity = t;
			// An object that was picked up can be put down somewhere else.
			if (a.to) {
				place = a.to;
				move = null;
			}
		}
		if (a.kind === 'prop-hide') opacity = 1 - t;
		if (a.kind === 'prop-look') {
			// The new drawing appears over the old one, which then goes away
			// behind it, so the object never turns transparent on the way.
			// Where only the words change, the drawing stays as it is.
			const kept =
					a.from.path === a.to.path &&
					Boolean(a.from.ghost) === Boolean(a.to.ghost) &&
					same(a.from.image, a.to.image),
				[out, into] = exchangeWords(a.from, a.to, t);
			looks =
				t < 1
					? [
							{
								look: a.from,
								opacity: kept ? 0 : 1 - clamp01(t * 2 - 1),
								words: out,
							},
							{
								look: a.to,
								opacity: kept ? 1 : clamp01(t * 2),
								words: into,
							},
						]
					: [{look: a.to, opacity: 1, words: wordsOf(a.to.text)}];
			look = a.to;
		}
		if (a.kind === 'tag')
			tag = a.tag ? {...a.tag, opacity: t, scale: lerp(1.35, 1, t)} : null;
		if (a.kind === 'prop-move') {
			place = a.to;
			move = t < 1 ? {from: a.from, t} : null;
		}
	}
	const base = baseOf(prop, look, place, actions, frame, actors);
	if (move) {
		const start = baseOf(prop, look, move.from, actions, frame, actors);
		// Hands lift and put down in an arc; on a surface the object slides.
		const lift =
			place.role || move.from.role ? 54 * Math.sin(Math.PI * move.t) : 0;
		for (const k of ['x', 'y', 'angle', 'opacity'])
			base[k] = lerp(start[k], base[k], move.t);
		base.y -= lift;
		base.depth = Math.max(start.depth, base.depth);
	}
	return {
		x: base.x,
		y: base.y,
		angle: base.angle,
		depth: base.depth,
		opacity: opacity * base.opacity,
		looks,
		tag,
		seen: look.seen,
		// Drawn together with this person, in front of the body.
		holder: place.role ?? move?.from.role ?? null,
		resting: !place.role && !place.hangs && !move,
		hanging: Boolean(place.hangs) && !move,
	};
}
export function propState(prop, index, actions, frame, actors = []) {
	if (prop.look) return stagePropState(prop, index, actions, frame, actors);
	let s = {...prop, opacity: frame >= prop.atFrame ? 1 : 0, scale: 1};
	for (const a of actions.filter((a) => a.prop === index)) {
		if (a.kind === 'prop-reveal') {
			const t = progress(frame, a);
			s.opacity = frame < a.at ? 0 : t;
			// Things that stand on the floor are heavy: they appear at full size.
			s.scale = prop.floor === undefined ? lerp(0.82, 1, t) : 1;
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
export function titleState(title, actions, frame) {
	const a = actions.findLast((x) => x.kind === 'title' && frame >= x.at);
	return a
		? {text: a.text, opacity: progress(frame, a)}
		: {text: title, opacity: headlineOpacity(actions, frame)};
}
export function cameraState(base, actions, frame) {
	let s = {...base};
	for (const a of actions.filter((a) => a.kind === 'reframe'))
		if (frame >= a.at) {
			// A cut shows the new view at once.
			const t = a.cut ? 1 : progress(frame, a);
			const tilt = lerp(a.from.tilt ?? 0, a.to.tilt ?? 0, t);
			s = {
				scale: lerp(a.from.scale, a.to.scale, t),
				x: lerp(a.from.x, a.to.x, t),
				y: lerp(a.from.y, a.to.y, t),
				...(tilt ? {tilt} : {}),
			};
		}
	return s;
}
// The light of the place follows the feeling of the story.
export function lightState(actions, frame) {
	const all = actions.filter((x) => x.kind === 'light' && frame >= x.at);
	const a = all.at(-1);
	if (!a) return null;
	const amount = progress(frame, a),
		before = all.at(-2)?.mood ?? 'day';
	const layers = [
		{mood: before, opacity: 1 - amount},
		{mood: a.mood, opacity: amount},
	].filter((x) => x.mood !== 'day' && x.opacity > 0);
	return layers.length ? layers : null;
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
	const light = lightState(actions, frame);
	return {
		...(light ? {light} : {}),
		...(beat.marker ? {marker: beat.marker} : {}),
		camera: cameraState(beat.camera, actions, frame),
		title: titleState(beat.title, actions, frame),
		overlays: beat.overlays.map((o, i) => mapOpacity(o, i, actions, frame)),
		props: beat.props.map((p, i) =>
			visible(propState(p, i, actions, frame, beat.actors)),
		),
		actors: beat.actors.map((a) => {
			const s = visible(actorState(a, actions, frame));
			// The narrator's mouth follows the loudness of the voice.
			return s && beat.voice?.role === a.role && s.art.mouth
				? {...s, mouth: Number(beat.voice.levels[frame] ?? 0)}
				: s;
		}),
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
