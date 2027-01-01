# Instagram Feed Preview

See how your Instagram grid will look before you post. Add photos, drag them into order, and plan the feed alone or with someone else.

## What it does

- Add photos and see them in an Instagram-style grid.
- Drag to change the order, and delete what doesn't fit.
- Work alone with everything saved in your browser.
- Or open a room and share its 8-character code. Everyone in the room sees uploads, moves and deletions live.

## Stack

- **App:** React 18, Vite, TypeScript, Tailwind CSS, Zustand and dnd-kit. Photos are kept in IndexedDB.
- **Room server** (`server/`): Express, Socket.IO and SQLite.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

For shared rooms, start the server too:

```bash
cd server
npm install
npm run dev          # http://localhost:3001
```

The app looks for the server at `http://localhost:3001`. That address is fixed in `src/store/collabStore.ts` and `src/components/CollabFeedGrid.tsx`, so change it there before hosting. Room uploads are limited to 10 MB per image.
