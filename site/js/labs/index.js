// 体験レッスン（ラボ）の一覧。ラボを足すときは import して LABS に加える。
// 各ラボ: { id, stage, title, cards: 関連カードID, steps: [{ id, title }], mount(el, api) }
import { binary } from './binary.js';
import { packet } from './packet.js';
import { keys } from './keys.js';
import { phishing } from './phishing.js';
import { sort } from './sort.js';
import { blocks } from './blocks.js';
import { sheet } from './sheet.js';
import { shortcuts } from './shortcuts.js';
import { rpa } from './rpa.js';
import { nextword } from './nextword.js';
import { webmap } from './webmap.js';
import { rooms } from './rooms.js';
import { reorder } from './reorder.js';
import { debug } from './debug.js';
import { program } from './program.js';
import { appmap } from './appmap.js';
import { devday } from './devday.js';
import { gittravel } from './gittravel.js';
import { conflict } from './conflict.js';
import { review } from './review.js';
import { actions } from './actions.js';
import { cloudflare } from './cloudflare.js';
import { supabase } from './supabase.js';
import { neon } from './neon.js';
import { iam } from './iam.js';
import { subjectb } from './subjectb.js';

export const LABS = [binary, packet, keys, phishing, sort, blocks, sheet, shortcuts, rpa, nextword, webmap, rooms, reorder, debug, program, appmap, devday, gittravel, conflict, review, actions, cloudflare, supabase, neon, iam, subjectb];
export const LAB_BY_ID = Object.fromEntries(LABS.map((l) => [l.id, l]));
export const labsForCard = (cardId) => LABS.filter((l) => l.cards.includes(cardId));
