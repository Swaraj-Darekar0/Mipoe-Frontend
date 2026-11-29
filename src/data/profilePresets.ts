export interface AestheticPreset {
  id: string;
  name: string;
  description: string;
  url: string;
  tag?: string;
}

export const PRESET_AVATARS: AestheticPreset[] = [
  // Girls
  {
    id: "avatar_desi_girl_pout",
    name: "Aaliyah (Desi Pout)",
    description: "Sleek bun, gold jhumkas & bindi with iconic playful pout",
    url: "/avatars/avatar_desi_girl_pout.webp",
    tag: "Playful"
  },
  {
    id: "avatar_desi_girl_wink",
    name: "Tara (Wink & Specs)",
    description: "High ponytail, round wire specs & cheeky tongue-bite wink",
    url: "/avatars/avatar_desi_girl_wink.webp",
    tag: "Cheeky"
  },
  {
    id: "avatar_desi_girl_bubblegum",
    name: "Meera (Bubblegum Pop)",
    description: "Bouncy curls & bindi blowing a pink bubblegum bubble",
    url: "/avatars/avatar_desi_girl_bubblegum.webp",
    tag: "Pop Art"
  },
  {
    id: "avatar_desi_girl_lipbite",
    name: "Zoya (Sassy Lip Bite)",
    description: "Flowing dark waves, baby braids & confident lip-bite",
    url: "/avatars/avatar_desi_girl_lipbite.webp",
    tag: "Editorial"
  },
  {
    id: "avatar_desi_girl_headphones",
    name: "Ananya (Studio Vibe)",
    description: "Blunt bob with bangs, clear retro specs & studio headphones",
    url: "/avatars/avatar_desi_girl_headphones.webp",
    tag: "Chill"
  },
  // Boys
  {
    id: "avatar_desi_boy_sweet_fade",
    name: "Kabir (Sweet Fade)",
    description: "Textured curly fade, silver Cuban chain & boy-next-door smile",
    url: "/avatars/avatar_desi_boy_sweet_fade.webp",
    tag: "Sweet"
  },
  {
    id: "avatar_desi_boy_aviator_flow",
    name: "Rohan (90s Curtain Specs)",
    description: "Curtain flow hair, clear aviator specs & gentle half-smile",
    url: "/avatars/avatar_desi_boy_aviator_flow.webp",
    tag: "Retro"
  },
  {
    id: "avatar_desi_boy_smoke_edgy",
    name: "Dev (Edgy Rebel)",
    description: "Clean buzz cut, razor eyebrow slit & smoke aesthetic",
    url: "/avatars/avatar_desi_boy_smoke_edgy.webp",
    tag: "Edgy"
  },
  {
    id: "avatar_desi_boy_nerd_smirk",
    name: "Arjun (Nerdy Chic)",
    description: "Messy wolf cut, stylish dark glasses & clever charming smirk",
    url: "/avatars/avatar_desi_boy_nerd_smirk.webp",
    tag: "Nerdy Cool"
  },
  {
    id: "avatar_desi_boy_earbud_smile",
    name: "Neil (Wholesome Wave)",
    description: "Short wave fade, wireless earbud, thin chain & magnetic smile",
    url: "/avatars/avatar_desi_boy_earbud_smile.webp",
    tag: "Magnetic"
  }
];

export const PRESET_BANNERS: AestheticPreset[] = [
  {
    id: "banner_mono_abstract",
    name: "Stars & Stencil Mono",
    description: "Clean brutalist typography & star constellation",
    url: "/banners/banner_mono_abstract.webp",
    tag: "Mono"
  },
  {
    id: "banner_y2k_orbit",
    name: "Chrome & Orbit Drop",
    description: "Y2K metallic chrome glow and minimal grid",
    url: "/banners/banner_y2k_orbit.webp",
    tag: "Y2K"
  },
  {
    id: "banner_streetwear_drop",
    name: "Studio Editorial Deck",
    description: "High fashion editorial lookbook background",
    url: "/banners/banner_streetwear_drop.webp",
    tag: "Editorial"
  },
  {
    id: "banner_desi_editorial",
    name: "Desi Street Transition",
    description: "Warm cultural street tones and rich hues",
    url: "/banners/banner_desi_editorial.webp",
    tag: "Desi Pop"
  },
  {
    id: "banner_creative_market",
    name: "Creative Marketplace Hub",
    description: "Clean modern gradient paper texture",
    url: "/banners/banner_creative_market.webp",
    tag: "Marketplace"
  }
];
