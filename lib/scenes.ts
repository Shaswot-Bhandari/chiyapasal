export interface Scene {
  id: string;
  labelNp: string;
  labelEn: string;
  bgImage: string;
  bgImageMobile: string;
  playlistLabel: string;
  accent: string;
}

export const scenes: Scene[] = [
  {
    id: "morning",
    labelNp: "बिहानको चिया",
    labelEn: "नयाँ बिहानी, नयाँ सुरुवात",
    bgImage: "/scenes/chiya-morning.webp",
    bgImageMobile: "/scenes/chiya-morning-mobile.webp",
    playlistLabel: "बिहानको प्लेलिस्ट",
    accent: "#d97b3f",
  },
  {
    id: "night",
    labelNp: "बेलुकाको चिया",
    labelEn: "साँझको सुकून",
    bgImage: "/scenes/chiya-night.webp",
    bgImageMobile: "/scenes/chiya-night-mobile.webp",
    playlistLabel: "बेलुकाको प्लेलिस्ट",
    accent: "#f4b942",
  },
  {
    id: "rain",
    labelNp: "झरी-चिया",
    labelEn: "बाहिर झरीको धुन, भित्र शान्तिको आभास",
    bgImage: "/scenes/chiya-rain.webp",
    bgImageMobile: "/scenes/chiya-rain-mobile.webp",
    playlistLabel: "झरीको प्लेलिस्ट",
    accent: "#7fa8b8",
  },
];
