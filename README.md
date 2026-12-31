<div align="center">

<img src="public/icon.svg" width="88" alt="">

# Diners

**"What do you want to eat?" Solved in one tap.**

![status: ready](https://img.shields.io/badge/status-ready-2ea44f) ![React: TypeScript](https://img.shields.io/badge/React-TypeScript-3178c6) ![Firebase: optional](https://img.shields.io/badge/Firebase-optional-f5820d) ![languages: English | עברית](https://img.shields.io/badge/languages-English%20|%20עברית-6e7781)

[**Open the app**](https://diners-bona5.web.app)

<img src="docs/media/demo.gif" width="800" alt="Ticking what is in the kitchen, getting a meal suggestion and spinning a random pick">

</div>

Diners picks a meal based on what is actually in your kitchen, and tells you why. You keep a food bank (fridge / freezer / pantry) and a list of appliances; it remembers what you made, plans the week and keeps the shopping list.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/media/decide.png" alt="One pick, with the reasons"><br><sub>One pick, with the reasons</sub></td>
    <td align="center" width="50%"><img src="docs/media/random.png" alt="Random pick when nobody can decide"><br><sub>Random pick when nobody can decide</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/media/meal.png" alt="Ingredients for the people eating"><br><sub>Ingredients for the people eating</sub></td>
    <td align="center" width="50%"><img src="docs/media/kitchen.png" alt="What is at home"><br><sub>What is at home</sub></td>
  </tr>
</table>

## Features

- **Decide**: one pick for right now, with the reasons: you have everything, it uses up food that won't keep, it's a favorite, you haven't made it lately. **Something else** passes on it for today, and meals you keep passing on come up less. Meal-time and mood chips (lazy, quick, after workout, high protein, light, veggie and more) change the pick, and filters cover calories, time, category and appliances. Every other idea is listed below in the same order: *Ready now*, *Almost* (missing 1–2 things) and *All*.
- **Cooking**: rough ingredient amounts for the number of people eating, then one big step at a time with timers taken from the recipe (several can run at once) and the screen kept on.
- **Leftovers**: say there are some after cooking and they're suggested first for the next 3 days. If you planned or started a meal and never logged it, Diners asks whether you made it.
- **What you eat**: kosher, vegetarian, vegan, or ingredients you never want. Suggestions suit everyone at home, and you can say who isn't eating tonight. Home members can see each other's settings. It only looks at ingredient names, so it doesn't replace checking labels for allergies.
- **Random pick** 🎲: a spin through the current ideas. Better matches come up more often.
- **Vote**: in a home with two or more people, put the top ideas to a vote. Everyone ticks what they'd be happy with, and the app says when you all agree.
- **Shopping list**: shared by the home. Add what a meal is missing in one tap; things that run out go on it too. *Worth buying* shows the single items that would complete the most meals. Ticked items go into the kitchen. **Copy list** gives plain lines you can paste into SuperMarkit.
- **Week plan**: plan meals by day, or let Diners fill the week with variety and what's at home, then add everything that's missing to the list.
- **Use first**: fresh food gets an estimated use-by date (you can change it). Food near its date is suggested first, and older food raises a "still there?" question. These are rough reminders, not food-safety advice.
- **Kitchen**: fill it in one go (tick a list or paste one), one-tap quick add of common foods, free-text add for anything else, grouped by fridge / freezer / pantry. Tap an item to set an amount (units, packs, kg, g, l, ml) or move it. After cooking, **We made it** remembers the meal, takes the amount used off counted items and removes what ran out. You can also register 15 appliance types (stove, oven, microwave, air fryer, toaster oven, Ninja grill, sandwich press, blender and more).
- **Meals**: 106 built-in meals, plus your own custom meals (ingredients, nice-to-haves, appliances, time, calories, protein, size, tags and steps). Custom meals belong to the home, so everyone in it sees them.
- **Not for me** 👎: hides a meal from your suggestions. It's personal, and you can undo it in Settings.
- **Homes**: a home is a food bank, appliances and custom meals. You can belong to several homes and switch between them. To share one, send its invite code or link (`/?join=CODE`).
- **Google sign-in**: your preferences, favorites and hidden meals are saved per user.
- **SuperMarkit integration** (optional): after a shopping trip in [SuperMarkit](https://supermarkit-b698b.firebaseapp.com), opening Diners shows a popup with what was bought. You pick what goes into the kitchen, where each item is stored and which home gets it, then add it. Amounts are added to what you already have (g↔kg, ml↔l), household items are left out, and you can also skip a trip or decide later. Connect it in Settings.
- **English / עברית**: the whole app, including all 106 meals, in Hebrew with a full right-to-left layout. Switch in Settings or on the sign-in screen.
- Light and dark mode, mobile-first layout, and you can install it as a PWA (add to home screen).

## Run it

```bash
npm install
npm run dev
```

If Firebase isn't configured, Diners runs in **demo mode**: there's no login and everything is stored in this browser. That's handy for trying it out.

## Turn on Google login and sharing (Firebase, free tier)

1. Create a project at <https://console.firebase.google.com>.
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.**
3. **Build → Firestore Database → Create database** (production mode, pick a region).
4. **Project settings → Your apps → Web app (`</>`)**, then copy the config values.
5. Copy `.env.example` to `.env` and fill in the values. Restart `npm run dev`.
6. Deploy the security rules (they make sure only members can read or edit a home, and only people with an invite code can join):

   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use --add        # pick your project
   firebase deploy --only firestore:rules
   ```

7. (Optional) Host it: `npm run build && firebase deploy --only hosting`. When you host on a custom domain, add that domain under **Authentication → Settings → Authorized domains**.

## SuperMarkit integration

The two apps stay independent; the only thing they share is a small contract. When a trip finishes, SuperMarkit writes one **receipt** per list, `receipts/{listId}_{sessionId}`, listing what was bought (`items[{name,category,quantity,unit}]`, plus store, shopper and `recipients` = the list's members). Its security rules let only list members read a receipt, and only a member who shopped can create one.

Diners opens a second, read-only Firebase connection to SuperMarkit's project (`src/integrations/supermarkit/`). You connect once per device through SuperMarkit's own Google sign-in, and it must be the same Google account as in Diners. It reads receipts addressed to your email from the last 30 days, and records the ones it has added or skipped in the home's `purchaseImports`. Without the `VITE_SUPERMARKIT_*` variables the feature is hidden.

One-time setup, done in SuperMarkit's Firebase project:
1. Deploy SuperMarkit's `firestore.rules` and `firestore.indexes.json`.
2. Add the domain Diners is served from to SuperMarkit's **Authentication → Settings → Authorized domains** (`localhost` is there by default).

To test locally without touching either real project, run SuperMarkit's emulators and set `VITE_SUPERMARKIT_EMULATOR=127.0.0.1` (optionally with `:authPort:firestorePort`) with Diners in demo mode.

## Data model (Firestore)

| Collection | What's inside |
|---|---|
| `users/{uid}` | name, photo, `activeHomeId`, `favorites{mealId:true}`, `banned{mealId:true}`, `diet{kosher,vegetarian,vegan,avoid}`, `passes{mealId:{n,at}}`, `integrations.supermarkit{email,connectedAt,autoPopup}` |
| `homes/{homeId}` | name, emoji, `memberIds[]`, `members{uid:{name,photo}}`, `pantry{key:{…,qty,unit,source}}`, `appliances{id:true}`, `customMeals{id:meal}`, `inviteCode`, `purchaseImports{receiptId:{status,by,at}}`, `history{id:{mealId,at,by}}`, `shopping{key:{…,done,mealId}}`, `plan{date:{mealId,by}}`, `poll{at,by,options,votes}`, `diets{uid:diet}` |
| `invites/{code}` | `homeId`, `createdBy` (lets a non-member find and join a home) |

Nested maps are updated one field at a time, so two people editing the same kitchen at once don't overwrite each other.

## Project layout

```
src/
  data/        ingredients, appliances and built-in meals (easy to extend)
  lib/         filtering, ranking (rank.ts), freshness, week plan + shopping (planning.ts), backend (Firebase / local demo)
  state/       AppContext: auth, profile, homes, actions
  components/  UI kit, meal card / detail / editor, pick card, vote, random picker
  screens/     Decide, Kitchen, Shop, Meals, Homes, Settings, Login
```

To add built-in meals, add a row to `src/data/meals.ts` (and its Hebrew text to `meals.he.ts`); amounts that differ from the per-person defaults go in `src/data/amounts.ts`. To add foods to quick add, edit `src/data/ingredients.ts`.
