# Supabase sozlamalari

1. Supabase’da yangi project yarating.
2. SQL Editor’da `schema.sql` faylining mazmunini ishga tushiring.
3. Authentication → Providers → Phone bo‘limini yoqing.
4. SMS provider (masalan, Twilio) kalitlarini Supabase’da sozlang.
5. `supabase-config.js` ichiga project URL va anon key kiriting:

```js
window.SUPABASE_CONFIG = {
  url: "https://PROJECT.supabase.co",
  anonKey: "YOUR_ANON_KEY",
};
```

6. Ish beruvchi uchun `profiles.role` ustunasida `employer` ni tanlang.
7. Admin uchun `profiles.role` ustunasida `admin` ni tanlang.

Kalitlarni `anon key` bilan ishlating; `service_role` keyni sayt yoki GitHub repozitoriyasiga joylamang.
