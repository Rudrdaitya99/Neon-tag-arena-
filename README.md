# NEON TAG AR

A lightweight, browser-based real-world QR tag-game prototype. Phones act as camera viewers and game controllers. It does **not** require ARCore.

## Prototype features
- Create or join a six-character room
- Peer-to-peer data connection using PeerJS
- Rear-camera preview
- QR player badges and QR target scanning
- Blue and Red teams; friendly fire disabled
- Simulated health, score and 3-minute match timer
- Mobile-first interface

## Run it
1. Enable GitHub Pages for this repository: **Settings → Pages → Deploy from a branch → main → /(root)**.
2. Open the published HTTPS URL on both phones.
3. Allow camera access on both phones.
4. One player creates a room and shares the six-character code.
5. The other player joins using that code.
6. Show each other your QR badges. Scan the opposing player's badge, then tap **TAG**.

## Current limitations
- This is an early prototype, not a finished or certified game.
- QR scanning identifies a target; it does not provide continuous 3D body tracking.
- Peer-to-peer connections depend on the public PeerJS signaling service and network/NAT conditions; some networks may block them.
- Production use would need a maintained backend, authenticated rooms, server-authoritative match state, anti-cheat validation and privacy/security review.
- Camera access requires HTTPS. GitHub Pages provides HTTPS.
- Play only in a safe, open area. Do not run while looking at the screen. Tags are simulated in the app; no physical device or projectile is involved.
