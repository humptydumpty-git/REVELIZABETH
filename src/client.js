import { createClient } from '@supabase/supabase-js';
export const recoveryLink = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery' || new URLSearchParams(window.location.search).get('type') === 'recovery';
const config = window.MINISTRY_SUPABASE || {};
export const configured = Boolean(config.url && config.publishableKey);
// Admin sessions must never outlive the browser tab: keep the token in
// sessionStorage (not localStorage) so closing the tab discards it. The
// admin also discards any restored session on every page load and signs
// out after five minutes idle, so a password is always demanded.
export const supabase = configured ? createClient(config.url, config.publishableKey, {
  auth: {
    storage: typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
}) : null;
export const site = window.MINISTRY_SITE || {};
export const setup = window.MINISTRY_SETUP || {};
