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
    name: "XOXO",
    description: "Gossip Girl inspired glam pout & sleek bun energy",
    url: "/avatars/avatar_desi_girl_pout.webp",
    tag: "XOXO"
  },
  {
    id: "avatar_desi_girl_wink",
    name: "How U Doin'?",
    description: "Friends inspired playful specs & confident wink",
    url: "/avatars/avatar_desi_girl_wink.webp",
    tag: "How U Doin'?"
  },
  {
    id: "avatar_desi_girl_bubblegum",
    name: "So Fetch",
    description: "Mean Girls inspired bubblegum pop curls",
    url: "/avatars/avatar_desi_girl_bubblegum.webp",
    tag: "So Fetch"
  },
  {
    id: "avatar_desi_girl_lipbite",
    name: "Bitchin'",
    description: "Stranger Things inspired bold braids & attitude",
    url: "/avatars/avatar_desi_girl_lipbite.webp",
    tag: "Bitchin'"
  },
  {
    id: "avatar_desi_girl_headphones",
    name: "Cool Cool Cool",
    description: "Brooklyn Nine-Nine inspired blunt bob & studio focus",
    url: "/avatars/avatar_desi_girl_headphones.webp",
    tag: "Cool Cool Cool"
  },
  // Boys
  {
    id: "avatar_desi_boy_sweet_fade",
    name: "Noice",
    description: "Brooklyn Nine-Nine inspired warm fade & easy charm",
    url: "/avatars/avatar_desi_boy_sweet_fade.webp",
    tag: "Noice"
  },
  {
    id: "avatar_desi_boy_aviator_flow",
    name: "Suit Up",
    description: "How I Met Your Mother inspired aviators & curtain flow",
    url: "/avatars/avatar_desi_boy_aviator_flow.webp",
    tag: "Suit Up"
  },
  {
    id: "avatar_desi_boy_smoke_edgy",
    name: "Diabolical",
    description: "The Boys inspired buzz cut & razor eyebrow slit",
    url: "/avatars/avatar_desi_boy_smoke_edgy.webp",
    tag: "Diabolical"
  },
  {
    id: "avatar_desi_boy_nerd_smirk",
    name: "Yeah, Science!",
    description: "Breaking Bad inspired dark frames & sharp smirk",
    url: "/avatars/avatar_desi_boy_nerd_smirk.webp",
    tag: "Yeah, Science!"
  },
  {
    id: "avatar_desi_boy_earbud_smile",
    name: "Litt Up",
    description: "Suits inspired crisp fade & winning confidence",
    url: "/avatars/avatar_desi_boy_earbud_smile.webp",
    tag: "Litt Up"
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
