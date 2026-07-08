# 👑 Castle Escape

A medieval-themed maze escape game built with **React Native** and **Expo**. Guide the princess through a procedurally generated castle maze, avoid fire traps and guards, and reach the exit gate before time runs out!

## 🎮 About the Game

Castle Escape challenges players to navigate a maze with multiple visible paths — but only **one true safe route** actually leads to freedom. Every other path hides fire traps 🔥 or guards 👹 that end the game instantly. Choose from three difficulty levels, race against a countdown timer, and try to beat your high score.

**Features:**
- Three difficulty levels (Easy, Medium, Hard) with scaling maze complexity
- Procedurally generated mazes — a new layout every time you play
- Countdown timer with urgency indicator
- Animated pop-up for win/loss with score display
- Persistent high score tracking across games
- Lightweight — built entirely with emojis and native components, no image assets

---

## 📋 Prerequisites

Before you begin, make sure you have the following installed on your computer:

| Requirement | Notes |
|---|---|
| **Node.js** (LTS, v18 or newer) | Download from [nodejs.org](https://nodejs.org) |
| **npm** | Comes bundled with Node.js |
| **Git** | Download from [git-scm.com](https://git-scm.com) |
| **A code editor** (optional) | VS Code recommended |
| **Expo Go app** | Install on your phone from the [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) (Android) or [App Store](https://apps.apple.com/app/expo-go/id982107779) (iOS) |

Verify Node and npm are installed correctly by running:
```bash
node -v
npm -v
```
Both commands should print version numbers without errors.

---

## 🚀 Getting Started

### Step 1: Clone the Repository

Open a terminal on your computer and run:
```bash
git clone <your-repository-url>
```
Replace `<your-repository-url>` with the actual URL of your GitHub/GitLab repo.

Then move into the project folder:
```bash
cd <repository-folder-name>
```

### Step 2: Install Dependencies

Install all required packages:
```bash
npm install
```
This reads the `package.json` file and downloads every library the project depends on (React, React Native, Expo, etc.) into a local `node_modules` folder.

### Step 3: Start the Development Server

Run:
```bash
npx expo start
```
This starts the **Metro bundler** and opens **Expo Dev Tools** in your terminal/browser, displaying a QR code.

---

## 📱 Running the App on Your Phone (via Expo Go)

1. Make sure your **phone and computer are connected to the same Wi-Fi network**.
2. Open the **Expo Go** app on your phone.
3. With `npx expo start` running in your terminal, a QR code will appear.
4. Scan the QR code:
   - **Android**: Open Expo Go → tap "Scan QR Code" → scan it directly in-app.
   - **iOS**: Open the phone's default **Camera** app → point it at the QR code → tap the notification that appears to open it in Expo Go.
5. The app will bundle and load on your phone. Wait a few seconds for the JavaScript bundle to download.
6. The **Castle Escape** title screen should appear — you're ready to play!

### Making Changes While Testing

Any time you save a change to the code on your computer, the app will automatically **hot-reload** on your phone within a few seconds — no need to rescan the QR code or restart anything.

---

## 🛠 Useful Commands Reference

| Command | What it does |
|---|---|
| `git clone <url>` | Downloads a copy of the repository to your computer |
| `cd <folder>` | Moves your terminal into the project folder |
| `npm install` | Installs all project dependencies listed in `package.json` |
| `npx expo start` | Starts the local development server and displays the QR code |
| `npx expo start --clear` | Starts the server and clears the bundler cache (use if you hit strange errors) |
| `npx expo start --tunnel` | Use if your phone and computer are on different networks (slower, but works over the internet) |

---

## ❓ Troubleshooting

- **QR code won't scan / "Something went wrong"**: Make sure both devices are on the same Wi-Fi network. If not possible, run `npx expo start --tunnel` instead.
- **Blank screen or stuck loading**: Shake your phone to open the Expo Go developer menu, then tap "Reload."
- **Changes not appearing on phone**: Confirm the terminal shows no red error text, and that you saved the file. Try `npx expo start --clear` to reset the cache.
- **"Metro Bundler" errors in terminal**: Stop the server (`Ctrl + C`), run `npm install` again, then restart with `npx expo start`.

---

## 📂 Project Structure

```
├── app/
│   ├── index.tsx        # Main game screen (all game logic + UI)
│   └── _layout.tsx       # Navigation/layout wrapper (Expo Router)
├── package.json          # Project dependencies and scripts
└── README.md              # This file
```

---

## 🧩 Tech Stack

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/) & [Expo Router](https://expo.github.io/router/docs/)
- TypeScript / JavaScript (no external UI libraries — built entirely with core React Native components)

---

Enjoy helping the princess escape the castle! 👸🏰
