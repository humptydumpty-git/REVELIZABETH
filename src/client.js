import { createClient } from '@supabase/supabase-js';
export const recoveryLink = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery' || new URLSearchParams(window.location.search).get('type') === 'recovery';
const config = window.MINISTRY_SUPABASE || {};
export const configured = Boolean(config.url && config.publishableKey);
export const supabase = configured ? createClient(config.url, config.publishableKey) : null;
export const site = window.MINISTRY_SITE || {};
export const setup = window.MINISTRY_SETUP || {};
