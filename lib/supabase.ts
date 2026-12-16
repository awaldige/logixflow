
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Variáveis do Supabase não encontradas. Verifique o arquivo .env.local.'
  )
}

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },

    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },

    global: {
      fetch: (url, options) =>
        fetch(url, {
          ...options,
          cache: 'no-store',
        }),
    },
  }
)
