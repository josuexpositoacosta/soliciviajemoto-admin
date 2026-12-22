import { InjectionToken } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** Cliente único de Supabase: la sesión y los datos comparten la misma identidad. */
export const SUPABASE = new InjectionToken<SupabaseClient>('Supabase', {
  providedIn: 'root',
  factory: () => createClient(environment.supabaseUrl, environment.supabaseAnonKey),
});
