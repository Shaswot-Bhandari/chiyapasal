# ☕ Chiya Pasal

**Chiya Pasal** is an immersive, aesthetic web application designed to bring the cozy, atmospheric vibe of a Nepali tea shop right to your screen. It features dynamic environments, integrated lofi music, ambient background sounds, and beautiful Nepali cultural elements. 

Whether you need to focus, study, or just relax, grab a cup of tea and enjoy the vibe.

## ✨ Features

- **🌅 Immersive Scenes**: Switch seamlessly between three beautifully crafted environments:
  - **Prabhat (Morning)**: Warm sunrise, falling leaves, and chirping birds.
  - **Barkha (Rain)**: Cozy rainy atmosphere with water droplets, lightning, and rain sounds.
  - **Ratri (Night)**: Peaceful night sky with fireflies, shooting stars, and crickets.
- **🎵 Seamless Music Player**: An integrated, invisible YouTube player that streams curated lofi playlists matching the vibe of each scene.
- **🌧️ Dynamic Weather & Interactivity**: Enjoy interactive particle effects! Click on the screen to trigger leaf bursts, water splashes, or shooting stars. Subtle parallax effects bring the 2D background to life.
- **🔊 Ambient Sound System**: Independent volume controls for environmental background noises (rain, birds, crickets) to perfectly mix with your music.
- **🇳🇵 Nepali Cultural Touches**: 
  - Live Nepali Clock displaying time and the current **Bikram Sambat (BS)** date.
  - "Chiya Lovers" live, fluctuating counter.
  - A rotating display of beautiful, inspiring Nepali quotes.
- **⌨️ Keyboard Shortcuts**:
  - `Space`: Play / Pause music
  - `Arrow Left` / `Arrow Right`: Previous / Next track
  - `Arrow Up` / `Arrow Down`: Volume Up / Down
  - `1`, `2`, `3`: Quick jump to Morning, Night, or Rain scenes.

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (React)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Language**: TypeScript
- **Icons**: [Lucide React](https://lucide.dev/)
- **Dates**: `nepali-date-converter`

## 🚀 Getting Started

### Prerequisites
Make sure you have Node.js installed on your machine.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Shaswot-Bhandari/chiyapasal.git
   cd chiyapasal
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up Environment Variables:**
   Copy the `.env.example` file and rename it to `.env.local`. 
   ```bash
   cp .env.example .env.local
   ```
   Add your YouTube Data API v3 key to `.env.local` to enable the music player:
   ```env
   NEXT_PUBLIC_YOUTUBE_API_KEY="your_api_key_here"
   ```

4. **Add Ambient Audio Files:**
   Due to file size, the ambient MP3 files are not included. Place your own 30-60 second looping audio files inside the `/public/sounds/` directory and name them:
   - `morning.mp3`
   - `rain.mp3`
   - `night.mp3`

5. **Run the development server:**
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📱 Responsive Design
Chiya Pasal is fully optimized for mobile devices! The UI intelligently collapses into an elegant glassmorphic "Settings" menu to keep your screen uncluttered while maintaining full control over your environment and music.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/Shaswot-Bhandari/chiyapasal/issues).

## 👨‍💻 Author
Made with ❤️ by [Shaswot](https://www.instagram.com/shaswot.b_/)
