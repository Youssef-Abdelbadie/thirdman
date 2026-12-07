# ThirdMan — Football Tactics Library & 2.5D Studio

An interactive 2D/2.5D football tactics platform and studio built with Next.js 15, TypeScript, and MongoDB. Users can explore curated tactical breakdowns backed by real-match references, analyze pitch control in real time, and design or share their own animated sequences.

**Live Demo:** https://thirdman-inky.vercel.app/

---

## Key Features

- **Curated Tactical Playbook:** 4 core phases (Possession, Attacking, Defending, Set Pieces) with scrollytelling breakdowns linked to real-match tactical references.
- **2D / 2.5D Pitch Engine:** Smooth player and ball movement with 4 camera presets (`2D Top-Down`, `Broadcast`, `Behind Goal`, `Touchline`) and inverse-rotated player markers.
- **Real-Time Tactical Overlays:**
  - **Voronoi Space Control** powered by `d3-delaunay` and HTML5 Canvas with live team control percentages.
  - **Automatic Offside Line** based on the second-last defender, halfway line, and ball position.
  - **Danger Zones:** Smart heuristic zone detection alongside custom user-drawn zones.
- **Interactive Tactical Studio (`/studio`):**
  - Drag-and-drop players and ball, formation presets (`4-3-3`, `4-2-3-1`, `3-2-5`, `4-4-2`), and drawing tools (`Pass`, `Run`, `Press`, `Zone`).
  - Frame-by-frame animation timeline with smooth interpolation, playback speed controls (`0.5x` / `1x` / `1.5x`), and Undo/Redo history.
  - **Save & Share** via MongoDB for shareable URLs, local JSON backup export, and an interactive Visual Quick-Guide for first-time users.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 15 (App Router), React, TypeScript |
| **Styling & Motion** | Tailwind CSS, Framer Motion |
| **State Management** | Zustand (with Undo/Redo history) |
| **Spatial Analytics** | `d3-delaunay`, HTML5 Canvas, Custom SVG Pitch Engine |
| **Database & API** | MongoDB Atlas, Mongoose, Next.js Route Handlers |
| **Deployment** | Vercel |

---

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/Youssef-Abdelbadie/thirdman.git
   cd thirdman
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env.local` file based on `.env.example` and set your MongoDB connection string:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/tactical-pitch-engine
   ```

4. **Run locally**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Author

**Youssef Abdelbadie** — Front-End Developer (React & Next.js)

- GitHub: https://github.com/Youssef-Abdelbadie
- Portfolio: https://youssef-abdelbadea.vercel.app
