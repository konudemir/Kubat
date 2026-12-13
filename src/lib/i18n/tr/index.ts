// Turkish UI strings, split by area (each file maps English text -> Turkish).
import { ASKAI } from './askai';
import { AUTH } from './auth';
import { BURN } from './burn';
import { COMMON } from './common';
import { DIET } from './diet';
import { EXERCISES } from './exercises';
import { EXTRAS } from './extras';
import { LEGAL } from './legal';
import { MISC } from './misc';
import { MUSCLES } from './muscles';
import { ONBOARDING } from './onboarding';
import { PROFILE } from './profile';
import { PROGRESS } from './progress';
import { TODAY } from './today';
import { TOOLS } from './tools';
import { WORKOUTS } from './workouts';

export const TR_AREAS = { ASKAI, AUTH, BURN, COMMON, DIET, EXERCISES, EXTRAS, LEGAL, MISC, MUSCLES, ONBOARDING, PROFILE, PROGRESS, TODAY, TOOLS, WORKOUTS };

export const TR: Record<string, string> = Object.assign({}, ...Object.values(TR_AREAS));
