// src/constants/game.js

// Los segundos que se reproducen en cada intento (1s, 2s, 4s, 7s, 11s, 16s)
export const ATTEMPT_DURATIONS = [0.5, 3, 5, 8, 10, 15]; 

export const MAX_ATTEMPTS = 6;

// Una lista de prueba para el buscador (después la haremos más grande)
export const MOCK_SONG_LIST = [
  { id: 1, title: "Ji Ji Ji", artist: "Patricio Rey y sus Redonditos de Ricota" },
  { id: 2, title: "De Música Ligera", artist: "Soda Stereo" },
  { id: 3, title: "Arrancarmelo", artist: "WOS" },
  { id: 4, title: "Costumbres Argentinas", artist: "Los Abuelos de la Nada" }
];