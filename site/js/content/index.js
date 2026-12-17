// 全カードをまとめる。ステージの順番は stages.js と同じ。
import school from './school.js';
import joho1 from './joho1.js';
import pc from './pc.js';
import ip from './ip.js';
import automation from './automation.js';
import sg from './sg.js';
import sc from './sc.js';
import fe from './fe.js';
import langs from './langs.js';
import devtools from './devtools.js';
import tools from './tools.js';
import worksite from './worksite.js';
import cloud from './cloud.js';
import aws from './aws.js';
import webdev from './webdev.js';
import genai from './genai.js';
import ai from './ai.js';
import models from './models.js';
import gp from './gp-tech.js';
import gpRisk from './gp-risk.js';
import gpWork from './gp-work.js';
import use_chatgpt from './use-chatgpt.js';
import use_copilot from './use-copilot.js';
import use_gemini from './use-gemini.js';
import use_claude from './use-claude.js';
import g from './g.js';
import gSyllabus from './g-syllabus.js';
import e from './e.js';
import e2 from './e2.js';

const withStage = (stage, list) => list.map((c) => ({ ...c, stage }));

export const CARDS = [
  ...withStage('school', school),
  ...withStage('school', joho1),
  ...withStage('school', pc),
  ...withStage('ip', ip),
  ...withStage('ip', automation),
  ...withStage('sg', sg),
  ...withStage('sc', sc),
  ...withStage('fe', fe),
  ...withStage('fe', langs),
  ...withStage('devtools', devtools),
  ...withStage('devtools', tools),
  ...withStage('devtools', worksite),
  ...withStage('cloud', cloud),
  ...withStage('cloud', aws),
  ...withStage('cloud', webdev),
  ...withStage('genai', genai),
  ...withStage('genai', ai),
  ...withStage('genai', models),
  ...withStage('genai', gp),
  ...withStage('genai', gpRisk),
  ...withStage('genai', gpWork),
  ...withStage('genai', use_chatgpt),
  ...withStage('genai', use_copilot),
  ...withStage('genai', use_gemini),
  ...withStage('genai', use_claude),
  ...withStage('g', g),
  ...withStage('g', gSyllabus),
  ...withStage('e', e),
  ...withStage('e', e2),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
