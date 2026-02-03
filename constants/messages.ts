export const WELCOME_MESSAGES = [
    "Live, Laugh, Love (unironically) 💖",
    "Gaslight, Gatekeep, Girlboss ✨",
    "Main Character Energy Activated 💅",
    "Hydrate or Diedrate 💧",
    "It's a bones day! 🦴",
    "Slay the day! ⚔️",
    "You're doing amazing, sweetie 📸",
    "Manifesting good vibes only 🔮",
    "Protect your peace ✌️",
    "Self-care isn't selfish 🧖‍♀️",
    "Radiate positivity (or just naps) 😴",
    "Embrace the chaos 🌪️",
    "Thriving, not just surviving 🌱",
    "Treat yo' self 🍦",
    "Sending you virtual hugs 🤗",
];

export const getRandomWelcomeMessage = () => {
    return WELCOME_MESSAGES[Math.floor(Math.random() * WELCOME_MESSAGES.length)];
};
