# CloudBook

Multi-platform monorepo for **CloudBook** (Web now, structured cleanly for Android, Windows, and additional native targets sharing core configuration, typography presets, block schemas, and Supabase sync).

## Repository Layout

```
cloudbook/
├── package.json                  # npm workspaces root ("apps/*", "packages/*")
├── server.js                     # Unified dev launcher -> apps/web/server.js
├── apps/
│   ├── web/                      # CloudBook Web application
│   │   ├── index.html            # Main workspace view
│   │   ├── auth.html             # Unified login / signup view
│   │   ├── login.html
│   │   ├── signup.html
│   │   ├── src/                  # Web UI controllers (ribbon, slash menu, menus, auth)
│   │   └── assets/               # Web image assets & logos
│   ├── android/                  # Android app workspace target
│   └── windows/                  # Windows desktop app workspace target
├── packages/
│   ├── shared/                   # Shared Supabase config, fonts, quotas & block constants
│   └── supabase/                 # Shared Supabase auth & workspace sync client
├── supabase/
│   └── migrations/               # Database schema, RLS policies & auth triggers
├── docs/                         # Design specs, architecture notes & MVP issues
└── tools/                        # Syntax checks & developer scripts
```

## Development

```bash
npm start
# or
node server.js
```

Runs the CloudBook web server at `http://localhost:3000/`. Run `npm run check` to syntax-validate all JavaScript files across the monorepo.
