import assert from 'node:assert/strict';
import {summarizePixelMotion} from './v3-qa.mjs';
const slideshow=summarizePixelMotion([0,...Array(180).fill(0)]);
assert.equal(slideshow.blocking,true);
const animated=summarizePixelMotion([0,...Array.from({length:180},(_,i)=>i%3===0?4:0)]);
assert.equal(animated.blocking,false);
assert.ok(animated.activeFraction>.2);
console.log('PASS pixel motion QA assertions');
